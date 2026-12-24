<div align="center">

<img src="docs/assets/oil.svg" alt="Oil" width="240">

**A stupidly slow language for building anything.**

[Get started](#get-started) · [Viscosity profiles](#viscosity-profiles) · [Benchmarks](#benchmarks) · [Guide](docs/guide/README.md) · [Examples](examples/README.md)

</div>

> [!WARNING]
> **Oil is early pre-alpha and will change a lot, with no backward compatibility before 1.0.**
> The ownership checker has [known gaps](.github/SECURITY.md#what-blood-does-and-doesnt-protect). The cryptography and TLS are unaudited. **Do not use them in production.**

Oil is a systems programming language forked from [Blood](https://github.com/anomalyco/blood). It compiles to native code and WebAssembly.

- **Full rebuilds.** `oil build` bypasses local, backing, and host object caches and recompiles every shard from scratch. `oil test` bypasses cached verdicts and executes every matched test.
- **SAE viscosity profiles.** `oil build --grade` selects `5W`, `10W-30` (default), or `90W` to configure codegen pacing, compilation concurrency, and per-block LLVM IR instrumentation.
- **Unoptimized code generation.** All builds emit `-O0` object code against the baseline scalar ISA with `noinline optnone`, LTO and PGO disabled, and debug line tables preserved.
- **Easy to test.** Functions list the services they use, such as the file system or the clock, so tests can replace them. The compiler resolves service calls at compile time.
  - **Property-based testing** runs a test with generated input and shrinks failures to small examples.
  - **Model checking** tests a condition in every reachable state of a finite model, using the [`verify`](pkg/verify/) library.
- **Memory safety.** Oil checks ownership at compile time, with no garbage collector and no lifetime parameters. Runtime traps report `oil spill: <kind>` and exit with status 101.
- **Structured concurrency.** Tasks can race, run in parallel or have a time limit. A scope waits for all of its tasks before it returns.
- **Compile-time code generation.** `@derive` generates JSON, command-line and HTTP code.
- **Batteries included.** The repository includes libraries for [native UI, SQL, HTTP and more](#batteries-included).

## Viscosity profiles

Oil selects its execution and compilation profile via `--grade <GRADE>` or `OIL_GRADE` (default `10W-30`). The `refine` subcommand is an alias for `build`.

| Profile | Flag / Env | Compilation & Codegen |
|---|---|---|
| `5W` | `--grade 5W` / `OIL_GRADE=5W` | `-O0`, `noinline optnone`, generic scalar ISA, no LTO/PGO, no object cache reuse, per-block `@__oil_visc_churn(0)` |
| `10W-30` *(default)* | `--grade 10W-30` / `OIL_GRADE=10W-30` | `5W` + single-threaded compilation + 3 volatile LCG rounds per basic-block terminator |
| `90W` | `--grade 90W` / `OIL_GRADE=90W` | `5W` + single-threaded compilation + 12 volatile LCG rounds per basic-block terminator |

## Benchmarks

Measured on Linux x86-64 (`bench/oil/main.blood`, Clang 21.1.8, Blood `0.0.22 --release` vs Oil `0.0.22`; all builds produce identical outputs `fib(34)=5702887`, `primes(150k)=13848`, `loop(50M)=1215610375`):

| Compiler / Profile | `fib(34)` | `primes(150k)` | `loop(50M)` | Total | Ratio vs Blood | Binary size |
|---|---:|---:|---:|---:|---:|---:|
| Blood `0.0.22 --release` | 24 ms | 8 ms | 7 ms | 40 ms | 1.0× | 107 KB |
| Oil `--grade 5W` | 128 ms | 48 ms | 291 ms | 468 ms | 11.7× | 289 KB |
| Oil `--grade 10W-30` *(default)* | 283 ms | 113 ms | 678 ms | 1,076 ms | 26.9× | 289 KB |
| Oil `--grade 90W` | 874 ms | 334 ms | 1,840 ms | 3,050 ms | 76.3× | 289 KB |

To reproduce from a repository checkout:

```sh
blood build --release oil_bench.main -o /tmp/bench-blood
./oil build --grade 5W oil_bench.main -o /tmp/bench-oil-5w
./oil refine --grade 10W-30 oil_bench.main -o /tmp/bench-oil-10w30
./oil build --grade 90W oil_bench.main -o /tmp/bench-oil-90w
```

## Get started

Build `oil` from source with the pinned Blood `0.0.22` seed toolchain:

```sh
blood load --stage-only .
blood build --dev blood.drive.main -o ./oil
./oil --version

./oil new hello && cd hello
../oil test
../oil run
```

| Platform | Needs |
|---|---|
| macOS 15+ on Apple Silicon | Xcode Command Line Tools |
| Linux x86-64 | glibc 2.27+, Clang 16+ |
| Linux arm64 | glibc 2.27+, Clang 16+ |
| Windows 10/11 x86-64 | Experimental, see the [Windows guide](docs/windows-bootstrap.md) |

WebAssembly builds need `wasm-ld`. See [`docs/targets.md`](docs/targets.md) for all `--target` values.

## Examples

Paste an example at the end of `main.blood` in the `hello` project and run `oil test`.

### Replace a service in a test

`provide` gives `page_size` an in-memory file system for this test.

```rust
fn page_size() -> u64 needs { std.sys.Fs } {
    let text = std.sys.Fs.read_text("page_size.txt") ?? ""
    std.num.parse_u64(text.trim()) ?? 25
}

test "read the page size from a file" {
    provide { std.sys.MemFs } {
        std.sys.write_text("page_size.txt", "50\n")?
        assert page_size() == 50
    }
}
```

### Find a pagination error

This property test fails because `page_count` rounds down when the last page is partly full.

```rust
fn page_count(rows: u64) -> u64 { rows / 25 }

test "all rows fit on the pages" (seed: u64, mut random: std.Tape) {
    let rows = random.pick(1000)
    assert page_count(rows) * 25 >= rows
}
```

With seed 0, `oil test` shrinks the input from 535 rows to 1 row. Running the printed `--replay` command shows `assertion_failed: 0 < 1`.

### Race two requests

`race` takes the first result, cancels the other simulated request and waits for it to stop.

```rust
test "the faster replica responds first" {
    provide { std.tasks.Tasks.Deterministic } {
        let source = race {
            { std.tasks.sleep(std.time.millis(40))?; "primary" },
            { std.tasks.sleep(std.time.millis(10))?; "replica" },
        }
        assert source == "replica"
    }
}
```

## Batteries included

Oil has its own libraries for native UI, databases, networking, data formats, compression and more. They live in the same repository as the compiler.

### Native apps

The `ui` library draws native windows on the GPU and includes controls, layout, text and animation.

<img src="docs/assets/ui.png" alt="A release checklist app with four switches, a progress bar and a Publish button" width="400">

This code draws the switches and the button, and handles their clicks. The [whole app](pkg/ui/examples/checklist.blood) is 64 lines.

```rust
v.col("card", ui.Box { style: card }) { mut v =>
    for i in 0..4u64 {
        if i > 0 { ui.kit.divider_h(mut v, "d${i}", .Dark) }
        ui.kit.switch(mut v, ITEMS[i], ITEMS[i], s.done[i], .Toggle(i), .Dark)
    }
}
ui.kit.button(mut v, "publish", label, btn, .Dark, .Publish)
```

```rust
fn on(mut s: State, move msg: Msg, move cmds: ui.Cmds<Msg>) -> ui.Cmds<Msg> {
    match msg {
        .Toggle(i) => { s.done[i] = !s.done[i]; s.published = false }
        .Publish => s.published = true
    }
    move cmds
}
```

### SQL

`sql` maps query results to structs. This example uses `bsqlite`, a SQLite implementation written in Blood/Oil. There is also a PostgreSQL client. To use it in a project, [add the packages](docs/guide/packages.md) `sql` and `sql.sqlite`.

```rust
@derive(sql.Row)
struct Order { customer: str, total: i64 }

test "find orders over 100" {
    provide { std.sys.Clock.Live, sql.sqlite.Memory } {
        sql.exec_script("CREATE TABLE orders(customer TEXT, total INTEGER)")?
        let _ = sql.exec(
            "INSERT INTO orders(customer, total) VALUES(?, ?), (?, ?)",
            [sql.text("Acme"), sql.int(45), sql.text("Beacon"), sql.int(180)],
        )?
        let query = "SELECT customer, total FROM orders WHERE total > ?"
        let rows = sql.query_as<Order>(query, [sql.int(100)])?
        assert rows.len() == 1 && rows[0].customer == "Beacon"
    }
}
```

### HTTP and JSON

`@derive(http.Api)` generates a router and a client from one definition. The test calls the API without opening a socket. This example needs the `http` package.

```rust
@derive(std.Json, Eq, Show)
struct User { id: i64, name: str }

@derive(http.Api)
service Users {
    @http.get(path: "/users/{id}")
    fn get(id: i64) -> User
}

layer UsersLive: Users {
    fn get(id: i64) -> User { User { id, name: "Ada" } }
}

test "get a user" {
    provide { UsersLive, Users.Http.App, http.Call.Loopback } {
        assert Users.Http.Client { base: "http://local" }.get(42)?.name == "Ada"
    }
}
```

### More libraries

| Area | Packages |
|---|---|
| Apps and terminals | [`ui`](pkg/ui/), [`tui`](pkg/tui/), [`terminal`](pkg/terminal/), [`vt`](pkg/vt/), [`motion`](pkg/motion/) |
| Databases | [`sql`](pkg/sql/), [`bsqlite`](pkg/bsqlite/), [`pg`](pkg/pg/), [`redis`](pkg/redis/), [`kv`](pkg/kv/) |
| Networking and monitoring | [`http`](pkg/http/), [`grpc`](pkg/grpc/), [`jsonrpc`](pkg/jsonrpc/), [`otel`](pkg/otel/), [`metrics`](pkg/metrics/) |
| Data formats | [`toml`](pkg/toml/), [`yaml`](pkg/yaml/), [`csv`](pkg/csv/), [`cbor`](pkg/cbor/), [`msgpack`](pkg/msgpack/), [`proto`](pkg/proto/), [`md`](pkg/md/) |
| Compression and archives | [`std.compress`](std/compress/) (deflate, gzip, zstd), [`lz4`](pkg/lz4/), [`xz`](pkg/xz/), [`snappy`](pkg/snappy/), [`zip`](pkg/zip/), [`tar`](pkg/tar/) |
| Text | [`regex`](pkg/regex/), [`diff`](pkg/diff/), [`fuzzy`](pkg/fuzzy/), [`syntax`](pkg/syntax/) |
| Images, audio and math | [`image`](pkg/image/), [`audio`](pkg/audio/), [`color`](pkg/color/), [`math`](pkg/math/) |

### Tools

The `oil` command builds, refines, checks, lints, tests, benchmarks and profiles code. It also manages packages and includes a language server.

## Repository

| Directory | Contents |
|---|---|
| [`examples/`](examples/README.md) | Small programs |
| [`apps/`](apps/) | Applications including [`bgrep`](apps/bgrep/), [`bfd`](apps/bfd/) and [`bjq`](apps/bjq/) |
| [`std/`](std/) | Standard library |
| [`pkg/`](pkg/) | First-party packages |
| [`compiler/`](compiler/) | Self-hosting compiler |
| [`bench/oil/`](bench/oil/) | Viscosity profile benchmarks |
| [`bench/wasm/`](bench/wasm/README.md) | WebAssembly benchmarks |
| [`skills/blood/`](skills/blood/SKILL.md) | Instructions for coding agents |

## License

Oil is [MIT licensed](LICENSE), forked from [Blood](https://github.com/anomalyco/blood).
