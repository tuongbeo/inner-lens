/**
 * Yang Blade (陽刃) table for attribution subjects that require a blade in the chart.
 *
 * Source (pinned, `classic.sanming-tonghui`, 卷05 論陽刃): the blade is "祿前一位", the branch one step
 * before the 祿 branch, and only the five yang stems have one ("甲丙戊庚壬五陽干有刃, 乙丁己辛癸五陰干無刃").
 * The text spells the table out: 甲 blade in 卯, 丙 and 戊 in 午, 庚 in 酉, 壬 in 子. The pinned-text
 * test (test/interpretation/yang-blade.test.ts) keeps this table locked to that section.
 *
 * Only the day stem is consulted. The text also names day blades (日刃), flying blades (飛刃) and weights
 * the year, month, day and hour positions differently; none of that is modelled here, so a "blade
 * present" match means only that some pillar branch is the day stem's blade branch.
 */
export const YANG_BLADE_BRANCH_BY_STEM: Readonly<Record<string, string>> = Object.freeze({
  "common.stem.jia": "common.branch.mao",
  "common.stem.bing": "common.branch.wu",
  "common.stem.wu": "common.branch.wu",
  "common.stem.geng": "common.branch.you",
  "common.stem.ren": "common.branch.zi",
});

/** Blade branch of a day stem; undefined for the five yin stems (and any unknown id). */
export function yangBladeBranchOf(dayStemId: string): string | undefined {
  return Object.hasOwn(YANG_BLADE_BRANCH_BY_STEM, dayStemId) ? YANG_BLADE_BRANCH_BY_STEM[dayStemId] : undefined;
}
