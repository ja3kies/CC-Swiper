use cc_swiper::tsr;

fn main() {
    if let Err(error) = tsr::run_native_host() {
        eprintln!("CC-Swiper native host error: {error}");
        std::process::exit(1);
    }
}
