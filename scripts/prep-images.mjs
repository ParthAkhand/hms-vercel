// Resize the SPEC photo-map images into public/images (max 1600w, q78, metadata stripped).
import sharp from "sharp";
import { mkdirSync, statSync } from "node:fs";

const SRC = "reference/original-site/images/";
const MAP = {
  CREW: "361a7c_5509250b9ce64a4699f196df1d0fce16~mv2.jpeg",
  FACILITY: "cb7b41_bf140816c8604e2bab098b41d347821ef000.jpg",
  GUARDS: "361a7c_49f05184d5724cb1ba1b37ca46725c5b~mv2.jpeg",
  STREET: "47b86e_d1a51afff92f4052aa2cc5ede3bd9955f000.jpg",
  APP: "47b86e_e4b01bb395fe4368bb27afb4b94d60f0f000.jpg",
  CONTROL: "47b86e_a2413e1d334b43f8a72986c2555541fc~mv2.jpeg",
  IDA: "47b86e_587f4104be904015a079ddc43162878e~mv2.jpg",
  ITPARK: "361a7c_ee461068ef9d4adcb78d6b5d6b8a7f88~mv2.jpeg",
  GUEST: "47b86e_9578f13fd33246d9b9e346b6073c5a9b~mv2.jpg",
  GARDEN: "361a7c_34d26aefba554c9985ca77e72ae1dc0df000.jpg",
  PRCA: "47b86e_c54876ad73484b8283f35212b1150763~mv2.jpg",
  SAMMAN: "47b86e_7136017933eb4ef199e34debaaba5043~mv2.jpeg",
  TEAM: "cb7b41_27b1fabbe8094d11a16897905a58f020~mv2.jpg",
  YELLOW: "47b86e_d8d524f02a6d45a7a985b1cf856cd2f8~mv2.jpeg",
  HORSE: "47b86e_0c617db407974a4c9a66bef93635050af000.jpg",
};
mkdirSync("public/images", { recursive: true });
const dims = {};
for (const [key, file] of Object.entries(MAP)) {
  const out = `public/images/${key.toLowerCase()}.jpg`;
  let q = 78;
  let info;
  do {
    info = await sharp(SRC + file).rotate().resize({ width: 1600, withoutEnlargement: true })
      .jpeg({ quality: q, mozjpeg: true }).toFile(out);
    q -= 8;
  } while (info.size > 400_000 && q > 30);
  dims[key] = [info.width, info.height];
  console.log(key.padEnd(9), `${info.width}x${info.height}`, `${Math.round(statSync(out).size / 1024)} KB`);
}
console.log(JSON.stringify(dims));
