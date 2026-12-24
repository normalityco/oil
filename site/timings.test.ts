import {expect, test} from "bun:test"
import {benchmarks} from "./timings"

const report = await benchmarks("../dist/home-src")

test("every oil viscosity profile records measurable overhead over blood -O3", () => {
  const suites = [report.w5, report.w10_30, report.w90, report.size]
  for (const {rows} of suites) {
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) {
      expect(r.tie).toBe(false)
      expect(r.blood).toBeGreaterThan(r.rival)
      expect(r.label.length).toBeLessThanOrEqual(22)
    }
  }
  expect(report.w5.rows[0]!.blood / report.w5.rows[0]!.rival).toBeGreaterThan(4)
  expect(report.w10_30.rows[0]!.blood / report.w10_30.rows[0]!.rival).toBeGreaterThan(20)
  expect(report.w90.rows[0]!.blood / report.w90.rows[0]!.rival).toBeGreaterThan(50)
})
