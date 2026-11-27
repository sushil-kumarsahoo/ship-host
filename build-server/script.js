const dotenv = require("dotenv");
dotenv.config();
const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const mime = require("mime-types");

const s3Client = new S3Client({
  region: "eu-north-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const PROJECT_ID = process.env.PROJECT_ID;

async function init() {
  console.log("Executinng script.js");
  const outDirPath = path.join(__dirname, "output");

  const childEnv = { ...process.env };
  delete childEnv.AWS_ACCESS_KEY;
  delete childEnv.AWS_SECRET_ACCESS_KEY;
  delete childEnv.BUCKET_NAME;

  const p = exec(`cd ${outDirPath} && npm install && npm run build`, {
    env: childEnv,
  });

  p.stdout.on("data", function (data) {
    console.log(data.toString());
  });

  p.stderr.on("data", function (data) {
    console.error(data.toString());
  });

  p.on("close", async function (code) {
    if (code !== 0) {
      console.error(`Build failed with exit code ${code}`);
      process.exit(code);
    }

    console.log("Build Complete");
    const distFolderPath = path.join(__dirname, "output", "dist");
    const distFolderContents = fs.readdirSync(distFolderPath, {
      recursive: true,
    });

    for (const filePath of distFolderContents) {
      const fullFilePath = path.join(distFolderPath, filePath);
      if (fs.lstatSync(fullFilePath).isDirectory()) continue;

      // const s3Key = filePath.replace(/\\/g, "/");
      // console.log("uploading", s3Key);

      const command = new PutObjectCommand({
        Bucket:"vercel-clone-sush-406193643191-eu-north-1-an",
        Key: `__outputs/${PROJECT_ID}/${filePath}`,
        Body: fs.createReadStream(fullFilePath),
        ContentType: mime.lookup(fullFilePath) || "application/octet-stream",
      });
      await s3Client.send(command);
      console.log("uploaded", fullFilePath);
    }
    console.log("Done...");
  });
}

init();
