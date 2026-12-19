# Phone performance protocol

Target cold launch to first accepted map tap under 3 seconds. Aim for 60 fps (16.7 ms frame). Record a 30 fps fallback separately. On a mid-range Android and iPhone, record model, OS, battery mode, cold and warm launch, median and 95th percentile frame time during pan, zoom and battle, peak memory, heat and dropped frames over 20 minutes. Repeat in both orientations.

Load perf-budget.html over the same origin. Reload for module load time. Run again repeats only the workloads. Compare five runs per device. Terrain timings exclude roads and drawing. The opinion benchmark includes the event API and squad ticks include battle resets. Browser emulation cannot verify thermals or real phone performance.
