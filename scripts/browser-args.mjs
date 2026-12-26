// UI tests can use the Mac GPU to stay responsive during the benchmark.
// Submission checks and capture keep their own consistent browser settings.
export const browserArgs = [
  "--enable-unsafe-swiftshader",
  ...(process.platform === "darwin"
    ? ["--enable-gpu", "--use-angle=metal"]
    : []),
];
