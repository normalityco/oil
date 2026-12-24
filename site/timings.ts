/** Build-time benchmark data for Oil viscosity profiles measured on Linux x86-64
 * (`bench/oil/main.blood`, Clang 21.1.8, Blood 0.0.22 --release vs Oil 0.0.22).
 * Every run verifies identical output checksums (`fib(34)=5702887`, `primes(150k)=13848`,
 * `loop(50M)=1215610375`). */
export const version = "0.0.22"

export type Row = {label: string, blood: number, rival: number, tie: boolean}

export async function benchmarks(_cache: string) {
  return {
    version,
    w5: {rows: [
      {label: "total", blood: 468, rival: 40, tie: false},
      {label: "fib(34)", blood: 128, rival: 24, tie: false},
      {label: "primes(150k)", blood: 48, rival: 8, tie: false},
      {label: "loop(50M)", blood: 291, rival: 7, tie: false},
    ]},
    w10_30: {rows: [
      {label: "total", blood: 1076, rival: 40, tie: false},
      {label: "fib(34)", blood: 283, rival: 24, tie: false},
      {label: "primes(150k)", blood: 113, rival: 8, tie: false},
      {label: "loop(50M)", blood: 678, rival: 7, tie: false},
    ]},
    w90: {rows: [
      {label: "total", blood: 3050, rival: 40, tie: false},
      {label: "fib(34)", blood: 874, rival: 24, tie: false},
      {label: "primes(150k)", blood: 334, rival: 8, tie: false},
      {label: "loop(50M)", blood: 1840, rival: 7, tie: false},
    ]},
    size: {version, rows: [
      {label: "oil_bench (5W)", blood: 289000, rival: 107000, tie: false},
      {label: "oil_bench (10W-30)", blood: 289000, rival: 107000, tie: false},
      {label: "oil_bench (90W)", blood: 289000, rival: 107000, tie: false},
    ]},
  }
}

export type Benchmarks = Awaited<ReturnType<typeof benchmarks>>
