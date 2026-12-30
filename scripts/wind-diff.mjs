// Compare corresponding unscaled RGBA pixels. Counts depend on image size and time sampled.
export function windDiff(a, b) {
  if (a.width !== b.width || a.height !== b.height)
    throw Error("Canvas dimensions changed");
  if (
    a.data.length !== a.width * a.height * 4 ||
    b.data.length !== a.data.length
  )
    throw Error("Invalid RGBA pixels");
  let changedPixels = 0,
    maxChannelDifference = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const difference = Math.max(
      ...[0, 1, 2, 3].map((c) => Math.abs(a.data[i + c] - b.data[i + c])),
    );
    if (difference > 4) changedPixels++;
    maxChannelDifference = Math.max(maxChannelDifference, difference);
  }
  return {
    changedPixels,
    maxChannelDifference,
    width: a.width,
    height: a.height,
  };
}
