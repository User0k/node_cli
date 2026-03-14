import { createReadStream } from "fs";
import readline from "readline";
import { parentPort, workerData } from "worker_threads";

const { filePath, start, end } = workerData;

const stream = createReadStream(filePath, { start, end });
const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

const stats = {
  total: 0,
  levelCounts: {},
  statusCounts: { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 },
  pathCounts: {},
  responseTimeSum: 0,
};

rl.on("line", (line) => {
  const parts = line.split(" ");
  if (parts.length < 7) return;

  const level = parts[1];
  const statusCode = parseInt(parts[3], 10);
  const responseTime = parseFloat(parts[4]);
  const path = parts.slice(6).join(" ");

  stats.total++;
  stats.levelCounts[level] = (stats.levelCounts[level] || 0) + 1;

  const codes = Math.floor(statusCode / 100) + "xx";
  if (stats.statusCounts[codes] !== undefined) {
    stats.statusCounts[codes]++;
  }

  stats.pathCounts[path] = (stats.pathCounts[path] || 0) + 1;
  stats.responseTimeSum += responseTime;
});

rl.on("close", () => {
  parentPort.postMessage(stats);
});
