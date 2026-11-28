const dotenv = require("dotenv");
dotenv.config();
const express = require("express");
const { generateSlug } = require("random-word-slugs");
const { ECSClient, RunTaskCommand } = require("@aws-sdk/client-ecs");

const app = express();
const PORT = 9000;
app.use(express.json());
const ecsclient = new ECSClient({
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
    region:'eu-north-1'
});

const config = {
  CLUSTER: "arn:aws:ecs:eu-north-1:406193643191:cluster/builder-cluster",
  TASK: "arn:aws:ecs:eu-north-1:406193643191:task-definition/builder-task",
};

app.post("/project", async (req, res) => {
  const { gitURL } = req.body || {};
  if (!gitURL) {
    return res.status(400).json({ error: "gitURL is required in JSON body" });
  }
  const projectSlug = generateSlug()

  //spin the container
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
            { name: "GIT_REPOSITORY_URL", value: gitURL },
            { name: "PROJECT_ID", value: projectSlug },
            { name: "AWS_ACCESS_KEY", value: process.env.AWS_ACCESS_KEY },
            {name: "AWS_SECRET_ACCESS_KEY",value: process.env.AWS_SECRET_ACCESS_KEY},
          ],
        },
      ],
    },
  });
  await ecsclient.send(command)
  return res.json({ status: 'queued', data:{ projectSlug, url:`http://${projectSlug}.localhost:8000` }})
});

app.listen(PORT, () => console.log(`API Server Running on ${PORT}`));
