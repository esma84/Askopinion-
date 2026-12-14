import assert from "node:assert/strict";
import test from "node:test";
import { filterCompetitors } from "../lib/filter";
import { nameInText, normalizeUrl } from "../lib/guard";
import type { SourceDoc } from "../lib/types";

const docs: SourceDoc[] = [
  {
    url: "https://funding.tech.eu/companies/acturo",
    title: "Acturo",
    text: "Şirket: Acturo\nÜlke: Germany\nYatırımcılar: Uplift Ventures",
    provider: "techeu",
  },
];

test("utm parametresini düşürür", () => {
  assert.equal(
    normalizeUrl("https://Example.com/path/?utm_source=x&id=1"),
    "https://example.com/path?id=1",
  );
});

test("adı metinde arar", () => {
  assert.equal(nameInText("Acturo", docs[0].text), true);
  assert.equal(nameInText("Hayali A.Ş.", docs[0].text), false);
});

test("kaynakta olmayan şirketi siler", () => {
  const kept = filterCompetitors(
    [
      { name: "Acturo", whatTheyDo: "Hamburg merkezli.", sourceUrl: "https://funding.tech.eu/companies/acturo" },
      { name: "Hayali A.Ş.", whatTheyDo: "Uydurma ürün.", sourceUrl: "https://funding.tech.eu/companies/acturo" },
      { name: "Acturo", whatTheyDo: "Başka site.", sourceUrl: "https://example.com/yok" },
    ],
    docs,
  );
  assert.deepEqual(kept.map((item) => item.name), ["Acturo"]);
  assert.equal(kept[0].basis, "metinde-geciyor");
});
