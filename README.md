# Oil

> **A stupidly slow language for building anything.**

Forked from [`anomalyco/blood`](https://github.com/anomalyco/blood) (MIT). Human blood has a dynamic viscosity of ~3–4 cP; crude and motor oils sit between ~15 and 400 cP—roughly **4–100× thicker**. Oil brings that exact physical fidelity to systems programming.

> [!WARNING]
> Oil is early pre-alpha and intentionally 4–100× slower than Blood.
> Everything that traps prints `oil spill:` and exits 101. Do not use it in production (unless you are billed by CPU-hour).

Oil compiles to native code and WebAssembly, with every optimization carefully removed:

- **SAE viscosity grades (`--grade` / `OIL_GRADE`).** Choose `5W` (~4–10× slower), `10W-30` (default, ~15–40× slower), or `90W` (~50–100×+ slower). Zero `sleep()` calls—every cycle is artisanal, CPU-bound, un-optimizable LLVM IR viscosity.
- **Non-incremental builds.** `oil build` ignores local, backing, and host object caches and recompiles every shard from scratch. On `10W-30` and `90W`, compilation runs single-threaded so you have time to reflect.
- **No optimization, ever.** Even with `--release`, Oil forces `-O0`, disables LTO and PGO, strips AVX2/NEON/SIMD target tuning back to generic scalar codegen, disables BIR inlining, and stamps `noinline optnone` onto every function.
- **Un-skipped tests.** `oil test` bypasses cached verdicts by default and re-runs tests whose inputs provably could not have changed, just to be thorough.
- **Memory safety & typed effects.** All of Blood's compile-time ownership checking, `needs`/`fails`, `provide`, property tests, and batteries-included packages—just flowing through a much narrower pipe.
- **Oil spills.** Runtime traps announce themselves cleanly with `oil spill: <kind> in <fn>`.

## Viscosity grades

| Grade | Flag / Env | Compiler & Codegen Behavior | Target Slowdown vs Blood `-O3` |
|---|---|---|---|
| **SAE 5W** | `--grade 5W` / `OIL_GRADE=5W` | `-O0`, `noinline optnone`, generic scalar CPU, no LTO/PGO, no BIR inlining, no object cache reuse, pure effect attrs stripped | ~4–10× |
| **SAE 10W-30** *(default)* | `--grade 10W-30` / `OIL_GRADE=10W-30` | All of `5W` + single-threaded compile + per-basic-block volatile LCG viscosity instrumentation | ~15–40× |
| **SAE 90W** | `--grade 90W` / `OIL_GRADE=90W` | All of `10W-30` + heavy per-basic-block volatile LCG viscosity churn (gear oil) | ~50–100×+ |

## Quick start

Build the `oil` compiler from source using the Blood `0.0.22` seed toolchain:

```sh
blood load --stage-only .
blood build --dev blood.drive.main -o ./oil
./oil --version
```

Build and run a program at any viscosity grade:

```sh
./oil new hello && cd hello
../oil build --grade 5W -o hello-5w
../oil build --grade 10W-30 -o hello-10w30
../oil build --grade 90W -o hello-90w
```

Or use the `refine` alias (`oil refine --grade 90W ...`) or set `OIL_GRADE=90W`.

## Benchmarks

Measured on Linux x86-64 (`bench/oil/main.blood`, Blood `0.0.22 --release` vs Oil `0.0.22`, Clang 21.1.8, identical checksums on all runs, zero `sleep()` calls):

| Compiler / Grade | `fib(34)` | `primes(150k)` | `loop(50M)` | Total | Slowdown vs Blood | Binary Size |
|---|---:|---:|---:|---:|---:|---:|
| **Blood `0.0.22 --release`** | 24 ms | 8 ms | 7 ms | **40 ms** | 1.0× | 107 KB |
| **Oil `--grade 5W`** | 128 ms (5.3×) | 48 ms (6.0×) | 291 ms (41.6×) | **468 ms** | **11.7×** | 289 KB (2.7×) |
| **Oil `--grade 10W-30`** *(default)* | 283 ms (11.8×) | 113 ms (14.1×) | 678 ms (96.9×) | **1,076 ms** | **26.9×** | 289 KB (2.7×) |
| **Oil `--grade 90W`** | 874 ms (36.4×) | 334 ms (41.8×) | 1,840 ms (262.9×) | **3,050 ms** | **76.3×** | 289 KB (2.7×) |

Reproduce:

```sh
blood build --release oil_bench.main -o /tmp/bench-blood
./oil build --grade 5W oil_bench.main -o /tmp/bench-oil-5w
./oil refine --grade 10W-30 oil_bench.main -o /tmp/bench-oil-10w30
./oil build --grade 90W oil_bench.main -o /tmp/bench-oil-90w
```

## License

MIT — forked from [Blood](https://github.com/anomalyco/blood). See [LICENSE](LICENSE).
