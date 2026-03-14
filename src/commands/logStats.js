import { createWriteStream } from "fs";
import { access, constants, stat } from "fs/promises";
import path from "path";
import os from "os";
import { Worker } from "worker_threads";

import { parseArgs } from "../utils/argParser.js";
import { resolvePath } from "../utils/pathResolver.js";

function getChunkBounds(fileSize, numChunks, chunkIndex) {
  const chunkSize = Math.ceil(fileSize / numChunks);
  let start = chunkIndex * chunkSize;
  let end = Math.min(start + chunkSize - 1, fileSize - 1);

  return { start, end };
}

function runWorker(workerData) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      path.join(process.cwd(), "src/workers/logWorker.js"),
      { workerData },
    );
    worker.on("message", resolve);
    worker.on("error", reject);
    worker.on("exit", (code) => {
      if (code !== 0)
        reject(new Error(`Worker stopped with exit code ${code}`));
    });
  });
}

export async function logStats(currentDir, args) {
  const options = parseArgs(args);
  const { input, output } = options;

  if (!input || !output) {
    console.log("Operation failed");
    return currentDir;
  }

  const resolvedInput = resolvePath(input, currentDir);
  const resolvedOutput = resolvePath(output, currentDir);

  await access(resolvedInput, constants.R_OK);

  const fileStats = await stat(resolvedInput);
  const fileSize = fileStats.size;
  const numWorkers = os.cpus().length;

  if (fileSize === 0) {
    const emptyStats = {
      total: 0,
      levels: {},
      status: { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 },
      topPaths: [],
      avgResponseTimeMs: 0,
    };
    await createWriteStream(resolvedOutput).end(
      JSON.stringify(emptyStats, null, 2),
    );

    console.log(`Successfully wrote logs into ${resolvedOutput}`);
    return currentDir;
  }

  const workerPromises = [];
  for (let i = 0; i < numWorkers; i++) {
    const { start, end } = getChunkBounds(fileSize, numWorkers, i);
    workerPromises.push(
      runWorker({
        filePath: resolvedInput,
        start,
        end,
      }).catch((err) => {
        throw new Error(`Worker ${i} failed: ${err.message}`);
      }),
    );
  }

  let partialResults;
  partialResults = await Promise.all(workerPromises);

  const merged = {
    total: 0,
    levelCounts: {},
    statusCounts: { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 },
    pathCounts: new Map(),
    responseTimeSum: 0,
  };

  for (const res of partialResults) {
    if (res.error) throw new Error(res.error);

    merged.total += res.total;
    merged.responseTimeSum += res.responseTimeSum;

    for (const [level, count] of Object.entries(res.levelCounts)) {
      merged.levelCounts[level] = (merged.levelCounts[level] || 0) + count;
    }

    merged.statusCounts["2xx"] += res.statusCounts["2xx"];
    merged.statusCounts["3xx"] += res.statusCounts["3xx"];
    merged.statusCounts["4xx"] += res.statusCounts["4xx"];
    merged.statusCounts["5xx"] += res.statusCounts["5xx"];

    for (const [path, count] of Object.entries(res.pathCounts)) {
      merged.pathCounts.set(path, (merged.pathCounts.get(path) || 0) + count);
    }
  }

  const avgResponseTimeMs =
    merged.total > 0 ? merged.responseTimeSum / merged.total : 0;

  const topPaths = Array.from(merged.pathCounts.entries())
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count);

  const outputStats = {
    total: merged.total,
    levels: merged.levelCounts,
    status: merged.statusCounts,
    topPaths,
    avgResponseTimeMs,
  };

  const writeStream = createWriteStream(resolvedOutput);
  writeStream.end(JSON.stringify(outputStats, null, 2));

  console.log(`Successfully wrote logs into ${resolvedOutput}`);
  return currentDir;
}
