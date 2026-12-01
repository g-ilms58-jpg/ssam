import { formatSchedule, itemMark } from "@/lib/korean";
import { blocksToText, labeledBlocks, listBlocks, numberedSections, type Block } from "@/lib/doc/blocks";
import { sensitiveWarnings } from "./common";

export const MEETING_KINDS = ["협의회 개최", "회의록", "협의 결과", "업무 분장"] as const;
export type MeetingKind = (typeof MEETING_KINDS)[number];

export type Agenda = { title: string; discussion: string; decision: string };
export type DutyRow = { name: string; duty: string; note: string };

export type MeetingInput = {
  kind: MeetingKind;
  name: string;
  date: string;
  startTime: string;
  endTime: string;
  place: string;
  attendees: string;
  chair: string;
  recorder: string;
  agendas: Agenda[];
  prepare: string;
  followUp: string;
  duties: DutyRow[];
};

export const emptyMeeting: MeetingInput = {
  kind: "협의회 개최",
  name: "",
  date: "",
  startTime: "",
  endTime: "",
  place: "",
  attendees: "",
  chair: "",
  recorder: "",
  agendas: [{ title: "", discussion: "", decision: "" }],
  prepare: "",
  followUp: "",
  duties: [{ name: "", duty: "", note: "" }],
};

const TITLE_SUFFIX: Record<MeetingKind, string> = {
  "협의회 개최": "개최 안내",
  회의록: "회의록",
  "협의 결과": "협의 결과",
  "업무 분장": "업무 분장",
};

export function generateMeeting(i: MeetingInput): { title: string; blocks: Block[]; text: string; warnings: string[] } {
  const name = i.name.trim();
  const title = name ? `${name} ${TITLE_SUFFIX[i.kind]}` : "";
  const when = formatSchedule(i.date, "", i.startTime, i.endTime);
  const agendas = i.agendas.filter((a) => a.title.trim() || a.discussion.trim() || a.decision.trim());
  const duties = i.duties.filter((d) => d.name.trim() || d.duty.trim());
  let body: Block[] = [];

  if (i.kind === "협의회 개최") {
    body = numberedSections([
      { title: "일시", body: when ? [{ t: "line", text: when, level: 1 }] : [] },
      { title: "장소", body: i.place.trim() ? [{ t: "line", text: i.place.trim(), level: 1 }] : [] },
      { title: "참석 대상", body: i.attendees.trim() ? [{ t: "line", text: i.attendees.trim(), level: 1 }] : [] },
      {
        title: "협의 안건",
        body: agendas.map((a, n) => ({ t: "line" as const, text: `${itemMark(1, n)} ${a.title.trim()}`, level: 1 })),
      },
      { title: "준비 및 협조 사항", body: listBlocks(i.prepare) },
    ]);
  } else if (i.kind === "회의록") {
    body = [
      {
        t: "table",
        head: ["구분", "내용"],
        rows: [
          ["일시", when],
          ["장소", i.place.trim()],
          ["참석자", i.attendees.trim()],
          ["진행", i.chair.trim()],
          ["기록", i.recorder.trim()],
        ].filter(([, v]) => v),
      },
      { t: "heading", text: "협의 내용" },
    ];
    agendas.forEach((a, n) => {
      body.push({ t: "line", text: `안건 ${n + 1}. ${a.title.trim()}` });
      if (a.discussion.trim()) {
        body.push({ t: "line", text: "가. 논의 내용", level: 1 }, ...listBlocks(a.discussion, 2));
      }
      if (a.decision.trim()) {
        body.push({ t: "line", text: `${a.discussion.trim() ? "나" : "가"}. 결정 사항`, level: 1 }, ...listBlocks(a.decision, 2));
      }
    });
    if (i.followUp.trim()) body.push({ t: "heading", text: "향후 계획" }, ...listBlocks(i.followUp));
  } else if (i.kind === "협의 결과") {
    body = numberedSections([
      {
        title: "협의 개요",
        body: labeledBlocks([
          ["일시", when],
          ["장소", i.place],
          ["참석", i.attendees],
        ]),
      },
      {
        title: "협의 결과",
        body: agendas.flatMap((a, n) => [
          { t: "line" as const, text: `${itemMark(1, n)} ${a.title.trim()}`, level: 1 },
          ...listBlocks(a.decision || a.discussion, 2),
        ]),
      },
      { title: "향후 계획", body: listBlocks(i.followUp) },
    ]);
  } else {
    body = [
      ...(i.date ? ([{ t: "right", text: `(${formatSchedule(i.date)} 기준)` }] as Block[]) : []),
      { t: "table", head: ["담당자", "업무 내용", "비고"], rows: duties.map((d) => [d.name, d.duty, d.note]) },
    ];
  }

  const blocks: Block[] = title ? [{ t: "title", text: title }, ...body] : body;

  const warnings: string[] = [];
  if (!name) warnings.push("협의회(회의) 이름을 입력하세요.");
  if (i.kind !== "업무 분장" && !i.date) warnings.push("일시를 입력하세요.");
  if (i.kind !== "업무 분장" && !agendas.length) warnings.push("안건을 1개 이상 입력하세요.");
  if (i.kind === "회의록" && agendas.some((a) => !a.decision.trim())) warnings.push("결정 사항이 비어 있는 안건이 있습니다.");
  if (i.kind === "업무 분장" && !duties.length) warnings.push("담당자와 업무를 입력하세요.");
  warnings.push(...sensitiveWarnings(agendas.map((a) => `${a.discussion}\n${a.decision}`).join("\n")));

  return { title, blocks, text: blocksToText(blocks), warnings };
}
