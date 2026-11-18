// tests/udemy-extractor.test.mjs — the pasted DevTools extractor (engine/tools/authoring/udemy-extractor.js)
//
// The extractor is run by hand in a browser, so nothing else would ever catch a regression in it.
// These tests boot it in jsdom with synthetic pages and a stubbed fetch:
//   1. an enterprise page whose payload carries NO curriculum → the API fallback must build it
//   2. an RSC payload split mid-token across chunks → the re-join must find it
//   3. VTT handling: rolling caption duplicates collapse, tags are stripped
// The real-page run (220 items / 198 videos / 204 texts) needs a 500 KB fixture and is done by hand.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";

const CODE = fs.readFileSync(path.join(process.cwd(), "engine/tools/authoring/udemy-extractor.js"), "utf8");
const VTT =
  "WEBVTT\n\n1\n00:00:01.000 --> 00:00:03.000\nBedrock is server-side.\n\n" +
  "2\n00:00:03.000 --> 00:00:06.000\nBedrock is server-side.\n\n" +
  "3\n00:00:06.000 --> 00:00:09.000\n<v Bob>Agents</v> call tools with consent.\n";

const captionRoutes = [
  [/\.vtt$/, () => ({ status: 200, ok: true, text: async () => VTT })],
  [
    /fields\[lecture\]=id,title,body/,
    () => ({ status: 200, ok: true, json: async () => ({ body: '<p>FAQ. <a href="https://docs.aws.amazon.com/x">AWS guide</a></p>' }) }),
  ],
  [
    /\/lectures\//,
    (u) => {
      const id = /lectures\/(\d+)\//.exec(u)?.[1];
      return { status: 200, ok: true, json: async () => ({ id, captions: [{ url: `https://x/${id}.vtt`, locale: "en_US" }] }) };
    },
  ],
];

async function boot({ html, url, routes, timeoutMs = 30000 }) {
  const dom = new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  const calls = { curriculumApi: 0, lectureApi: 0, vtt: 0 };
  window.fetch = async (u) => {
    for (const [re, fn] of routes) if (re.test(String(u))) return fn(String(u), calls);
    return { status: 404, ok: false, text: async () => "", json: async () => null };
  };
  let blob = null;
  window.URL.createObjectURL = (b) => {
    blob = b;
    return "blob:x";
  };
  window.URL.revokeObjectURL = () => {};
  window.HTMLAnchorElement.prototype.click = function () {};
  window.eval(CODE);

  const t0 = Date.now();
  while (!blob && Date.now() - t0 < timeoutMs) await new Promise((r) => setTimeout(r, 100));
  assert.ok(blob, "the extractor must always download a payload");
  return { payload: JSON.parse(await blob.text()), calls, window };
}

const HEAD = `<link rel="preload" href="https://img-c.udemycdn.com/course/480x270/2789348_a.jpg">`;

test("enterprise page with no curriculum payload falls back to the curriculum API", async () => {
  const items = {
    count: 4,
    next: null,
    results: [
      { _class: "chapter", id: 1, title: "Course Introduction" },
      { _class: "lecture", id: "18436272", title: "Course Introduction - Please Watch", asset: { asset_type: "Video", duration: 235 } },
      { _class: "lecture", id: "25380000", title: "Amazon Bedrock", asset: { asset_type: "Video", duration: 180 } },
      { _class: "quiz", id: "q1", title: "Course Expectations Quiz", asset: { asset_type: "Quiz" } },
    ],
  };
  const { payload, calls } = await boot({
    html: `<html><head>${HEAD}<meta name="description" content="deep-dive for SAP-C02"></head><body><div>player</div></body></html>`,
    url: "https://nter.udemy.com/course/aws-solutions-architect-professional/learn/lecture/18436272#content",
    routes: [
      [
        /subscriber-curriculum-items/,
        (u, c) => {
          c.curriculumApi++;
          return { status: 200, ok: true, json: async () => items };
        },
      ],
      ...captionRoutes,
    ],
  });

  assert.equal(calls.curriculumApi, 1, "the API fallback must be used exactly once (one page of results)");
  assert.equal(payload.courseId, "2789348", "course id comes from the CDN image path");
  assert.equal(payload.items.length, 3, "a chapter is not an item: 2 lectures + 1 quiz");
  assert.equal(payload.items.filter((x) => x.type === "VIDEO_LECTURE").length, 2);
  assert.equal(payload.items.filter((x) => x.type === "QUIZ").length, 1);
  assert.ok(String(payload.curriculum_via).includes("API"), `via must name the API, got ${payload.curriculum_via}`);
  assert.equal(payload.exam_version_written_for, "SAP-C02", "the version comes from the meta description");
  assert.equal(payload.video_seconds, 415);
  assert.equal(payload.items.filter((x) => x.text).length, 2);
  assert.match(payload.items.find((x) => x.title === "Amazon Bedrock").text, /Agents call tools with consent/);
});

test("RSC payload split across self.__next_f.push chunks is re-joined", async () => {
  const curr = {
    sections: [
      {
        title: "Section One",
        items: [
          { id: "111", type: "VIDEO_LECTURE", title: "IAM", durationInSeconds: 120, aiSummary: "IAM basics." },
          { id: "222", type: "ARTICLE_LECTURE", title: "Note", durationInSeconds: 30 },
        ],
      },
    ],
  };
  const json = JSON.stringify({ curriculum: curr });
  const third = Math.ceil(json.length / 3);
  const chunks = [json.slice(0, third), json.slice(third, third * 2), json.slice(third * 2)];
  const pushes = chunks.map((c) => `<script>self.__next_f.push([1,${JSON.stringify(c)}])</script>`).join("\n");

  const { payload } = await boot({
    html: `<html><head>${HEAD}</head><body>${pushes}</body></html>`,
    url: "https://nter.udemy.com/course/aws-solutions-architect-professional/learn/lecture/111",
    routes: captionRoutes,
  });

  assert.equal(payload.items.length, 2);
  assert.equal(payload.sections, 1);
  assert.ok(String(payload.curriculum_via).includes("RSC"), `via must name the RSC path, got ${payload.curriculum_via}`);
  assert.equal(payload.ai_summaries, 1, "aiSummary survives the chunk re-join");
  assert.match(payload.items.find((x) => x.type === "ARTICLE_LECTURE").text, /AWS guide \(https:\/\/docs\.aws\.amazon\.com\/x\)/);
});

test("when subscribed-courses 404s, the bare-lecture endpoint is chosen and used", async () => {
  const { payload, calls } = await boot({
    html: `<html><head>${HEAD}</head><body><script>self.__next_f.push([1,${JSON.stringify(
      JSON.stringify({ curriculum: { sections: [{ title: "S", items: [{ id: "18436272", type: "VIDEO_LECTURE", title: "Intro", durationInSeconds: 60 }] }] } })
    )}])</script></body></html>`,
    url: "https://nter.udemy.com/course/x/learn/lecture/18436272",
    routes: [
      [/users\/me\/subscribed-courses\/\d+\/lectures\//, (u, c) => {
        c.subscribedCourses = (c.subscribedCourses || 0) + 1;
        return { status: 404, ok: false, text: async () => "", json: async () => null };
      }],
      [/api-2\.0\/lectures\/\d+\//, (u, c) => {
        c.bareLecture = (c.bareLecture || 0) + 1;
        const id = /lectures\/(\d+)\//.exec(u)?.[1];
        return { status: 200, ok: true, json: async () => ({ id, asset: { captions: [{ url: `https://x/${id}.vtt`, locale: "en_GB" }] } }) };
      }],
      [/\.vtt$/, () => ({ status: 200, ok: true, text: async () => VTT })],
    ],
  });

  assert.equal(payload.items.filter((x) => x.text).length, 1, "the lecture text must still be captured");
  assert.match(payload.items[0].text, /Agents call tools with consent/);
  assert.ok(calls.bareLecture >= 1, "the fallback endpoint must be used");
  assert.ok(calls.subscribedCourses >= 1, "the probe must try the first spelling before falling back");
});

test("rolling caption duplicates collapse and inline tags are stripped", async () => {
  const { payload } = await boot({
    html: `<html><head>${HEAD}</head><body><script>self.__next_f.push([1,${JSON.stringify(
      JSON.stringify({ curriculum: { sections: [{ title: "S", items: [{ id: "9", type: "VIDEO_LECTURE", title: "V", durationInSeconds: 60 }] }] } })
    )}])</script></body></html>`,
    url: "https://nter.udemy.com/course/x/learn/lecture/9",
    routes: captionRoutes,
  });
  const text = payload.items[0].text;
  assert.equal(text, "Bedrock is server-side. Agents call tools with consent.");
  assert.equal((text.match(/Bedrock is server-side/g) || []).length, 1, "the duplicate cue must appear once");
});
