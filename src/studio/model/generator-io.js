import { BUILDING_PROFILES_BY_TYPE } from "./presets.js";

export function buildCommunityYaml(config) {
  const counts = {};
  config.buildings.forEach((b) => {
    const group = BUILDING_PROFILES_BY_TYPE[b.type] || BUILDING_PROFILES_BY_TYPE.house;
    const opt = group.options.find((o) => o.id === b.siteArchetype) || group.options[0];
    const genType = opt.generatorType || "home";
    counts[genType] = (counts[genType] || 0) + 1;
  });

  const withPv = config.buildings.filter((b) => b.pv.enabled).length;
  const withBat = config.buildings.filter((b) => b.electrical_storage.enabled).length;
  const withChg = config.buildings.filter((b) => b.chargers.length > 0).length;
  const typesStr = Object.entries(counts)
    .map(([k, v]) => `${k}: ${v}`)
    .join(", ");
  const resMin = Math.max(1, Math.round((Number(config.env.seconds_per_time_step) || 900) / 60));

  const conds = [];
  if (config.env.topology_mode === "dynamic") conds.push("  membership: {joins: 2, leaves: 1}");
  if (config.env.demand_response.enabled) conds.push("  demand_response: {requests_per_year: 4}");
  if (config.env.robustness.enabled) conds.push("  disturbances: {dose: 1.0}");
  if (config.buildings.some((b) => b.simulate_power_outage)) {
    conds.push("  grid_interruptions: {share: 1.0}");
  }

  return [
    `name: ${config.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
    `seed: ${config.env.random_seed}`,
    `period: {start: "${config.env.start_date}", end: "2025-12-31"}`,
    `resolution_minutes: ${resMin}`,
    `sites:`,
    `  types: {${typesStr}}`,
    `  require: {with_pv: ${withPv}, with_battery: ${withBat}, with_charger: ${withChg}}`,
    config.env.community_market.enabled
      ? `settlement: {local_price_ratio: ${config.env.community_market.local_price_ratio_to_grid_import}, export_price: 0.0}`
      : null,
    conds.length ? `conditions:\n${conds.join("\n")}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildPythonRunner(config, workflow) {
  const schemaPath = workflow === "generate" ? "./dataset/schema.json" : "schema.json";
  const lines = ["from citylearn.citylearn import CityLearnEnv"];

  if (config.baselineType && config.baselineType !== "none") {
    const bCls = config.baselineType.split(".").pop();
    const bMod = config.baselineType.split(".").slice(0, -1).join(".");
    lines.push(`from ${bMod} import ${bCls}`);
  }
  if (
    (config.controllerCategory === "rbc" || config.controllerCategory === "rl") &&
    config.agentType
  ) {
    const cCls = config.agentType.split(".").pop();
    const cMod = config.agentType.split(".").slice(0, -1).join(".");
    const imp = `from ${cMod} import ${cCls}`;
    if (!lines.includes(imp)) lines.push(imp);
  }

  lines.push("");

  if (config.baselineType && config.baselineType !== "none") {
    const bCls = config.baselineType.split(".").pop();
    lines.push("# 1. Run reference baseline");
    lines.push(
      `env_base = CityLearnEnv("${schemaPath}", render_mode="end", render_directory="./results/baseline")`,
    );
    lines.push(`${bCls}(env_base).learn(episodes=1)`);
    lines.push("");
  }

  if (config.controllerCategory === "custom") {
    lines.push("# 2. Run your own Python controller");
    lines.push(
      `env = CityLearnEnv("${schemaPath}", render_mode="end", render_directory="./results/controller")`,
    );
    lines.push("obs, info = env.reset()");
    lines.push("while not env.terminated:");
    lines.push("    actions = my_policy(obs)  # plug in your RL / MARL / MPC agent");
    lines.push("    obs, reward, terminated, truncated, info = env.step(actions)");
  } else if (
    (config.controllerCategory === "rbc" || config.controllerCategory === "rl") &&
    config.agentType
  ) {
    const cCls = config.agentType.split(".").pop();
    const eps = config.controllerCategory === "rl" ? 10 : 1;
    lines.push("# 2. Run selected controller");
    lines.push(
      `env = CityLearnEnv("${schemaPath}", render_mode="end", render_directory="./results/controller")`,
    );
    lines.push(`${cCls}(env).learn(episodes=${eps})`);
  }

  lines.push("print('Done! Open ./results in CityLearn Studio -> Visualize results')");
  return lines.join("\n");
}

export function buildCliCommand(workflow, dataSource) {
  if (workflow === "generate") {
    return "python -m builder.build community.yaml --out ./dataset && python run_simulation.py";
  }
  if (dataSource === "own") {
    return "# Place schema.json and run_simulation.py alongside your CSV / Parquet files, then run:\npython run_simulation.py";
  }
  return 'pip install "citylearn[parquet]" && python run_simulation.py';
}
