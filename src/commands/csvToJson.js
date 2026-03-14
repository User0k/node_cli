import { createReadStream, createWriteStream } from "fs";
import { access, constants } from "fs/promises";
import { Transform } from "stream";
import { pipeline } from "stream/promises";

import { parseArgs } from "../utils/argParser.js";
import { resolvePath } from "../utils/pathResolver.js";

class CsvToJsonTransform extends Transform {
  constructor() {
    super({ objectMode: false });
    this.headers = null;
    this.isFirstObject = true;
    this.lineBuffer = "";
  }

  _transform(chunk, _, callback) {
    const data = this.lineBuffer + chunk.toString();
    const lines = data.split("\n");
    this.lineBuffer = lines.pop();

    for (const line of lines) {
      if (line.trim() === "") continue;

      if (!this.headers) {
        this.headers = line.split(",").map((h) => h.trim());
      } else {
        const obj = this.#parseCsvLine(line);
        const objStr = JSON.stringify(obj);

        if (this.isFirstObject) {
          this.push("[" + objStr);
          this.isFirstObject = false;
        } else {
          this.push("," + objStr);
        }
      }
    }
    callback();
  }

  _flush(callback) {
    if (this.lineBuffer && this.lineBuffer.trim() !== "") {
      if (!this.headers) {
        this.headers = this.lineBuffer.split(",").map((h) => h.trim());
      } else {
        const obj = this.#parseCsvLine(this.lineBuffer);
        const objStr = JSON.stringify(obj);

        if (this.isFirstObject) {
          this.push("[" + objStr);
          this.isFirstObject = false;
        } else {
          this.push("," + objStr);
        }
      }
    }

    if (this.headers && !this.isFirstObject) {
      this.push("]");
    } else {
      this.push("[]");
    }

    callback();
  }

  #parseCsvLine(line) {
    const values = line.split(",").map((v) => v.trim());
    const obj = {};
    this.headers.forEach((header, i) => {
      obj[header] = values[i] || "";
    });
    return obj;
  }
}

export async function csvToJson(currentDir, args) {
  const options = parseArgs(args);
  const { input, output } = options;

  if (!input || !output) {
    console.log("Operation failed");
    return currentDir;
  }

  const resolvedInput = resolvePath(input, currentDir);
  const resolvedOutput = resolvePath(output, currentDir);

  await access(resolvedInput, constants.R_OK);

  const readStream = createReadStream(resolvedInput);
  const writeStream = createWriteStream(resolvedOutput);
  const transform = new CsvToJsonTransform();

  await pipeline(readStream, transform, writeStream);

  console.log(`Successfully converted ${resolvedInput} to ${resolvedOutput}`);
  return currentDir;
}
