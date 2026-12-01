const dotenv = require("dotenv");
dotenv.config();
const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const mime = require("mime-types");
const {Redis} = require('ioredis');

const publisher = new Redis(process.env.REDIS_URL);

const s3Client = new S3Client({
  region: "eu-north-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const PROJECT_ID = process.env.PROJECT_ID;
const DEPLOYMENT_ID = process.env.DEPLOYMENT_ID;

function publishLog(log){
  return publisher.publish(`logs:${PROJECT_ID}`, JSON.stringify({ DEPLOYMENT_ID, log }));
}

async function init() {
  console.log("Executinng script.js");
  publishLog('Build started...')
  const outDirPath = path.join(__dirname, "output");

  const childEnv = { ...process.env };
  delete childEnv.AWS_ACCESS_KEY;
  delete childEnv.AWS_SECRET_ACCESS_KEY;
  delete childEnv.BUCKET_NAME;
  delete childEnv.REDIS_URL;
  delete childEnv.REDIS_URL;

  const p = exec(`cd ${outDirPath} && npm install && npm run build`, {
    env: childEnv,
  });

  p.stdout.on("data", function (data) {
    console.log(data.toString());
    publishLog(data.toString());
  });

  p.stderr.on("data", function (data) {
    console.error('Error',data.toString());
    publishLog(`error:${data.toString()}`);
  });

  p.on("close", async function (code) {
    if (code !== 0) {
      console.error(`Build failed with exit code ${code}`);
      await publishLog(`Build failed with exit code ${code}`);
      await publisher.quit();
      process.exit(code);
    }

    console.log("Build Complete");
    publishLog('Build complete');
    const distFolderPath = path.join(__dirname, "output", "dist");
    const distFolderContents = fs.readdirSync(distFolderPath, {
      recursive: true,
    });
    
    publishLog('Starting to upload');
    for (const filePath of distFolderContents) {
      const fullFilePath = path.join(distFolderPath, filePath);
      if (fs.lstatSync(fullFilePath).isDirectory()) continue;

      console.log('uploading', filePath);
      publishLog(`uploading ${filePath}`);
      

      const command = new PutObjectCommand({
        Bucket:"vercel-clone-sush-406193643191-eu-north-1-an",
        Key: `__outputs/${PROJECT_ID}/${filePath}`,
        Body: fs.createReadStream(fullFilePath),
        ContentType: mime.lookup(fullFilePath) || "application/octet-stream",
      });
      await s3Client.send(command);
      console.log("uploaded", fullFilePath);
      publishLog(`uploaded ${filePath}`)
    }
    await publishLog("Done");
    await publisher.quit(); 
    console.log("Done...");
    process.exit(0);
  });
}

init();
