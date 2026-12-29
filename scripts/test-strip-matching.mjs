import test from "node:test";
import assert from "node:assert/strict";
import { placeCrop, placeStrips } from "./strip-matching.mjs";
const picture = (w, h, f) => ({
  width: w,
  height: h,
  pixels: Uint32Array.from({ length: w * h }, (_, i) =>
    f(i % w, Math.trunc(i / w)),
  ),
});
const value = (x, y) => 0xff020100 + x + 700 * y;
test("Require a unique exact shift, including the last possible corner", () => {
  const background = picture(89, 44, value);
  const top = picture(11, 9, value);
  const edge = picture(12, 18, (x, y) => value(x + 77, y + 26));
  assert.deepEqual(placeCrop(background, edge), {
    x: 77,
    y: 26,
    w: 12,
    h: 18,
    supported: 216,
    unchanged: 216,
    status: "exact",
  });
  assert.deepEqual(placeCrop(background, top), {
    x: 0,
    y: 0,
    w: 11,
    h: 9,
    supported: 99,
    unchanged: 99,
    status: "exact",
  });
  edge.pixels[0] = 0;
  edge.pixels[7] = 0x7f000000;
  assert.deepEqual(placeCrop(background, edge), {
    x: 77,
    y: 26,
    w: 12,
    h: 18,
    supported: 214,
    unchanged: 214,
    status: "exact",
  });
  edge.pixels[1] ^= 1;
  assert.equal(placeCrop(background, edge).status, "unmatched");
});
test("Repeated art and low-information backgrounds cannot identify a pose", () => {
  const sheet = picture(64, 64, (x, y) => value(x % 16, y));
  const part = picture(16, 16, value);
  assert.equal(placeCrop(sheet, part).status, "ambiguous");
  assert.equal(
    placeCrop(
      sheet,
      picture(9, 9, () => 0),
    ).status,
    "too few supported pixels",
  );
  assert.equal(
    placeCrop(sheet, picture(7, 9, value)).status,
    "too few supported pixels",
  );
  assert.equal(
    placeCrop(
      sheet,
      picture(12, 12, () => 0xff123456),
    ).status,
    "too few colors",
  );
  assert.throws(() => placeCrop(part, sheet), /dimensions/);
  assert.throws(() => placeCrop(sheet, { ...part, height: 5 }), /dimensions/);
});
import { replayInputs } from "./replay-inputs.mjs";
test("Masked pixels and flattened transparency both keep identifiable RGB in the archived walk", () => {
  const cases = [
    ["luna", 420, 58, { x: 0, y: 0, w: 70, h: 58 }, 371, 204, 1408, 1408],
    ["sol", 450, 53, { x: 0, y: 0, w: 75, h: 53 }, 370, 204, 3975, 0],
    ["astra", 450, 54, { x: 4, y: 1, w: 64, h: 50 }, 374, 205, 3200, 3200],
  ];
  for (const [model, width, height, box, x, y, supported, unchanged] of cases) {
    const key = "063/" + model + "/01";
    const { source, input } = replayInputs([key]).get(key);
    const url = source.match(/data:image\/png;base64,[a-zA-Z0-9+/=]+/)[0];
    const entry = {
      url,
      width,
      height,
      boxes: [box, { ...box, x: width - 4 }, { ...box, y: -1 }],
    };
    assert.deepEqual(placeStrips(source, input, [entry]), [
      {
        strip: [width, height],
        cell: box,
        x,
        y,
        w: box.w,
        h: box.h,
        status: "exact",
        supported,
        unchanged,
      },
    ]);
  }
});
test("Ignore art that is absent from the saved submission and reject mismatched sizes", () => {
  const { source, input } = replayInputs(["063/sol/01"]).get("063/sol/01");
  const url = source.match(/data:image\/png;base64,[a-zA-Z0-9+/=]+/)[0];
  const strip = {
    url,
    width: 440,
    height: 53,
    boxes: [{ x: 0, y: 0, w: 75, h: 53 }],
  };
  assert.deepEqual(placeStrips("", input, [strip]), []);
  assert.throws(
    () => placeStrips(source, input, [strip]),
    /Mismatched PNG dimensions/,
  );
});
