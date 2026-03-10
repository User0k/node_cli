import path from "node:path";

export function resolvePath(filePath, currentWorkingDirectory) {
  if (path.isAbsolute(filePath)) {
    return filePath;
  }

  return path.resolve(currentWorkingDirectory, filePath);
}
