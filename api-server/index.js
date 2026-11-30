const dotenv = require("dotenv");
dotenv.config();
const express = require("express");
const { generateSlug } = require("random-word-slugs");
const { ECSClient, RunTaskCommand } = require("@aws-sdk/client-ecs");
const { Server } = require("socket.io");
const Redis = require("ioredis");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const prisma = require("./prismaClient");
const authRoutes = require("./routes/auth");
const { requireAuth } = require("./middleware/auth");
const { z } = require("zod");

const app = express();
const PORT = 9000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());
app.use("/auth", authRoutes);

const subscriber = new Redis(process.env.REDIS_URL);
const io = new Server({
  cors: {
    origin: "*",
  },
});

io.listen(9001);
console.log("Socket server running on 9001");

io.on("connection", (socket) => {
  socket.on("subscribe", (channel) => {
    socket.join(channel);
    socket.emit("message", `Joined ${channel}`);
  });
});

io.httpServer.on("error", (err) => console.error("Socket error:", err.message));
subscriber.on("error", (err) => console.error("Redis error:", err.message));

const ecsclient = new ECSClient({
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
  region: "eu-north-1",
});

const config = {
  CLUSTER: "arn:aws:ecs:eu-north-1:406193643191:cluster/builder-cluster",
  TASK: "arn:aws:ecs:eu-north-1:406193643191:task-definition/builder-task",
};

app.post("/project", requireAuth, async (req, res) => {
  const schema = z.object({
    name: z.string(),
    gitURL: z.string(),
  });
  const safeParseResult = schema.safeParse(req.body);
  if (!safeParseResult.success)
    return res
      .status(400)
      .json({ error: "Invalid Data, Please Provide Valid gitUrl" });

  const { name, gitURL } = safeParseResult.data;

  const project = await prisma.project.create({
    data: {
      name,
      userId: req.user.userId,
      gitUrl: gitURL,
      subDomain: generateSlug(),
    },
  });
  return res.json({ status: "success", data: { project } });
});

app.post("/deploy", requireAuth, async (req, res) => {
  const { projectId } = req.body || {};
  if (!projectId) {
    return res.status(400).json({ error: "projectId is required" });
  }

  const project = await prisma.project.findUnique({ where: { id: projectId } });

  if (!project) return res.status(404).json({ error: "Project not found" });

  //check if there any deployment in progress or queue
  const activeDeployment = await prisma.deployment.findFirst({
    where: {
      projectId,
      status: { in: ["QUEUED", "IN_PROGRESS"] },
    },
  });

  if (activeDeployment) {
    return res.status(409).json({
      error: "A deployment is already queued or in progress for this project",
      deployment: activeDeployment,
    });
  }

  const deployment = await prisma.deployment.create({
    data: {
      project: { connect: { id: projectId } },
      status: "QUEUED",
    },
  });

  //spin up the container
  const command = new RunTaskCommand({
    cluster: config.CLUSTER,
    taskDefinition: config.TASK,
    launchType: "FARGATE",
    count: 1,
    networkConfiguration: {
      awsvpcConfiguration: {
        subnets: [
          "subnet-07f7108f66758d434",
          "subnet-07e6a420bf6ac8d6d",
          "subnet-09ad8aa304c60a75c",
        ],
        securityGroups: ["sg-00b4a8f85abdcadfa"],
        assignPublicIp: "ENABLED",
      },
    },
    overrides: {
      containerOverrides: [
        {
          name: "builder-image",
          environment: [
            { name: "GIT_REPOSITORY_URL", value: project.gitUrl },
            { name: "PROJECT_ID", value: project.subDomain },
            { name: "DEPLOYMENT_ID", value: deployment.id },
            { name: "AWS_ACCESS_KEY", value: process.env.AWS_ACCESS_KEY },
            {
              name: "AWS_SECRET_ACCESS_KEY",
              value: process.env.AWS_SECRET_ACCESS_KEY,
            },
            { name: "REDIS_URL", value: process.env.REDIS_URL },
          ],
        },
      ],
    },
  });
  await ecsclient.send(command);
  return res.json({
    status: "queued",
    data: {
      projectId: project.id,
      deploymentId: deployment.id,
      projectSlug: project.subDomain,
      url: `http://${project.subDomain}.localhost:8000`,
    },
  });
});

async function initRedisSubscribe() {
  console.log("subscribed to logs...");

  subscriber.psubscribe("logs:*");
  subscriber.on("pmessage", (pattern, channel, message) => {
    io.to(channel).emit("message", message);
  });
}

initRedisSubscribe();

app.listen(PORT, () => console.log(`API Server Running on ${PORT}`));
