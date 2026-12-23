//! 后台定时采样并向前端推送监视快照。

use std::time::Duration;

use tauri::{AppHandle, Emitter, Manager, Runtime};

use super::state::MetricsState;
use crate::shell::window_labels;
use crate::tools::ToolsState;

const SAMPLE_INTERVAL: Duration = Duration::from_secs(2);
const EVENT_MONITOR_METRICS: &str = "monitor-metrics";

/// 启动后台采样线程；仅在监视器启用且浮窗存在时采样并推送。
pub fn spawn<R: Runtime>(app: AppHandle<R>) {
    let result = std::thread::Builder::new()
        .name("monitor-sampler".into())
        .spawn(move || run(app));
    if let Err(err) = result {
        eprintln!("monitor sampler spawn failed: {err}");
    }
}

fn run<R: Runtime>(app: AppHandle<R>) {
    loop {
        std::thread::sleep(SAMPLE_INTERVAL);
        if !should_sample(&app) {
            continue;
        }
        match app.state::<MetricsState>().snapshot() {
            Ok(metrics) => {
                if let Err(err) = app.emit(EVENT_MONITOR_METRICS, metrics) {
                    eprintln!("monitor metrics emit failed: {err}");
                }
            }
            Err(err) => eprintln!("monitor metrics sample failed: {err}"),
        }
    }
}

fn should_sample<R: Runtime>(app: &AppHandle<R>) -> bool {
    app.try_state::<ToolsState>()
        .is_some_and(|state| state.monitor_enabled())
        && app.get_webview_window(window_labels::MONITOR).is_some()
}
