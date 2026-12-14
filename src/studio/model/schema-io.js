import { createBaseConfig, makeBuilding } from "./presets.js";

export function parseImportedSchema(rawJson, filename = "schema.json") {
  const parsed = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Schema must be a JSON object.");
  }

  const cfg = createBaseConfig("scratch");
  cfg.dataSource = "own";
  cfg.importedRawSchema = structuredClone(parsed);
  cfg.importedFileName = filename;
  cfg.name = filename.replace(/\.json$/i, "") || "Imported Schema";

  if (parsed.seconds_per_time_step != null) {
    cfg.env.seconds_per_time_step = Number(parsed.seconds_per_time_step);
  }
  if (parsed.simulation_start_time_step != null) {
    cfg.env.simulation_start_time_step = Number(parsed.simulation_start_time_step);
  }
  if (parsed.simulation_end_time_step != null) {
    cfg.env.simulation_end_time_step = Number(parsed.simulation_end_time_step);
    cfg.durationPreset = "custom";
  }
  if (parsed.random_seed != null) cfg.env.random_seed = Number(parsed.random_seed);
  if (parsed.start_date) cfg.env.start_date = String(parsed.start_date);
  if (parsed.topology_mode) cfg.env.topology_mode = String(parsed.topology_mode);
  if (parsed.render_file_format) cfg.env.render_file_format = String(parsed.render_file_format);
  if (parsed.interface) cfg.env.interface = String(parsed.interface);
  if (typeof parsed.central_agent === "boolean") cfg.env.central_agent = parsed.central_agent;

  if (parsed.community_market) {
    cfg.env.community_market.enabled = Boolean(parsed.community_market.enabled);
    if (parsed.community_market.local_price_ratio_to_grid_import != null) {
      cfg.env.community_market.local_price_ratio_to_grid_import = Number(
        parsed.community_market.local_price_ratio_to_grid_import,
      );
    }
  }
  if (parsed.demand_response) {
    cfg.env.demand_response.enabled = Boolean(parsed.demand_response.enabled);
    if (parsed.demand_response.baseline_window_seconds != null) {
      cfg.env.demand_response.baseline_window_seconds = Number(
        parsed.demand_response.baseline_window_seconds,
      );
    }
    if (parsed.demand_response.requests_file) {
      cfg.env.demand_response.requests_file = String(parsed.demand_response.requests_file);
    }
  }
  if (parsed.robustness) {
    cfg.env.robustness.enabled = Boolean(parsed.robustness.enabled);
    const mods = parsed.robustness.modules || {};
    ["observations", "forecasts", "actions", "assets"].forEach((m) => {
      if (mods[m] && typeof mods[m].enabled === "boolean") {
        cfg.env.robustness[m] = mods[m].enabled;
      }
    });
  }
  if (parsed.observation_bundles) {
    Object.keys(cfg.env.observation_bundles).forEach((k) => {
      if (typeof parsed.observation_bundles[k] === "boolean") {
        cfg.env.observation_bundles[k] = parsed.observation_bundles[k];
      }
    });
  }
  if (parsed.derived_forecasts?.load_pv_method) {
    cfg.env.derived_load_pv_method = parsed.derived_forecasts.load_pv_method;
  }

  if (parsed.buildings && Object.keys(parsed.buildings).length) {
    cfg.buildings = Object.entries(parsed.buildings).map(([bKey, bVal], idx) => {
      const es = bVal.electrical_service || {};
      const is3 = es.mode === "three_phase";
      const pp = es.limits?.per_phase || {};
      const pvAttr = bVal.pv?.attributes || {};
      const batAttr = bVal.electrical_storage?.attributes || {};
      const chargers = Object.entries(bVal.chargers || {}).map(([cKey, cVal]) => {
        const ca = cVal.attributes || {};
        return {
          id: cKey,
          file: cVal.charger_simulation || `${cKey}.csv`,
          max_charge: ca.max_charging_power ?? ca.nominal_power ?? 7.4,
          min_charge: ca.min_charging_power ?? 1.4,
          max_v2g: ca.max_discharging_power ?? 0,
          min_v2g: ca.min_discharging_power ?? 0,
          efficiency: ca.efficiency ?? 0.95,
          phase: ca.phase_connection || "L1",
        };
      });
      const deferrables = Object.entries(bVal.deferrable_appliances || {}).map(([dKey, dVal]) => ({
        id: dKey,
        profiles: dVal.cycle_profiles_file || "profiles.csv",
        schedule: dVal.flexibility_schedule_file || "schedule.csv",
        threshold: dVal.attributes?.trigger_threshold ?? 0.5,
      }));
      return makeBuilding(`IMP${idx}`, bKey, "house", {
        expanded: idx === 0,
        threePhase: is3,
        defaultSplit: es.default_split || (is3 ? "balanced" : "L1"),
        totalImport: es.limits?.total?.import_kw ?? (is3 ? 20.7 : 6.9),
        totalExport: es.limits?.total?.export_kw ?? (is3 ? 20.7 : 6.9),
        l1: pp.L1?.import_kw ?? 6.9,
        l1Export: pp.L1?.export_kw ?? pp.L1?.import_kw ?? 6.9,
        l2: pp.L2?.import_kw ?? 6.9,
        l2Export: pp.L2?.export_kw ?? pp.L2?.import_kw ?? 6.9,
        l3: pp.L3?.import_kw ?? 6.9,
        l3Export: pp.L3?.export_kw ?? pp.L3?.import_kw ?? 6.9,
        energy_simulation: bVal.energy_simulation || `${bKey}.csv`,
        weather: bVal.weather || "weather.csv",
        pricing: bVal.pricing || "pricing.csv",
        carbon_intensity: bVal.carbon_intensity || "carbon_intensity.csv",
        simulate_power_outage: Boolean(bVal.simulate_power_outage),
        outage_vehicle_to_building: Boolean(bVal.outage_vehicle_to_building),
        pv: bVal.pv
          ? {
              kw: pvAttr.nominal_power ?? 5.0,
              mode: pvAttr.generation_mode || "per_kw",
              autosize: Boolean(bVal.pv.autosize),
            }
          : null,
        bess: bVal.electrical_storage
          ? {
              kwh: batAttr.capacity ?? 10,
              kw: batAttr.nominal_power ?? 5,
              initial_soc: batAttr.initial_soc ?? 0.5,
              depth_of_discharge: batAttr.depth_of_discharge ?? 0.9,
              efficiency: batAttr.efficiency ?? 0.92,
              loss_coefficient: batAttr.loss_coefficient ?? 0.0,
              capacity_loss_coefficient: batAttr.capacity_loss_coefficient ?? 0.00001,
              phase: bVal.electrical_storage_phase_connection || "L1",
              autosize: Boolean(bVal.electrical_storage.autosize),
            }
          : null,
        chargers,
        deferrables,
      });
    });
    const first = cfg.buildings[0];
    cfg.sharedFiles = {
      weather: first.weather,
      pricing: first.pricing,
      carbon_intensity: first.carbon_intensity,
    };
  }

  if (parsed.electric_vehicles_def) {
    cfg.evFleet = Object.entries(parsed.electric_vehicles_def).map(([evKey, evVal]) => {
      const a = evVal.battery?.attributes || {};
      return {
        id: evKey,
        capacity: a.capacity ?? 60,
        power: a.nominal_power ?? 22,
        initSoc: a.initial_soc ?? 0.35,
        targetSoc: 0.8,
        dod: a.depth_of_discharge ?? 0.9,
        eff: a.efficiency ?? 0.92,
        loss: a.loss_coefficient ?? 0.0,
        pattern: "commuter",
        dailyDistance: "typical",
        homeCharger: "any",
        workCharger: "none",
      };
    });
  }

  return cfg;
}

export function buildCityLearnSchema(config) {
  const base = config.importedRawSchema ? structuredClone(config.importedRawSchema) : {};
  const origBuildings = base.buildings || {};
  const buildings = {};

  config.buildings.forEach((b) => {
    const key = b.name.replace(/\s+/g, "_");
    const origB = origBuildings[key] ? structuredClone(origBuildings[key]) : {};
    const o = {
      ...origB,
      include: b.include,
      type: origB.type || "citylearn.building.Building",
      energy_simulation: b.energy_simulation,
      weather: b.weather,
      pricing: b.pricing,
      carbon_intensity: b.carbon_intensity,
    };
    if (b.simulate_power_outage) o.simulate_power_outage = true;
    else if ("simulate_power_outage" in origB) o.simulate_power_outage = false;
    if (b.outage_vehicle_to_building) o.outage_vehicle_to_building = true;
    else if ("outage_vehicle_to_building" in origB) o.outage_vehicle_to_building = false;

    if (b.pv.enabled) {
      o.pv = {
        ...(origB.pv || {}),
        type: "citylearn.energy_model.PV",
        autosize: b.pv.autosize,
        attributes: {
          ...(origB.pv?.attributes || {}),
          nominal_power: b.pv.nominal_power,
          generation_mode: b.pv.generation_mode,
        },
      };
    } else {
      delete o.pv;
    }

    if (b.electrical_storage.enabled) {
      const st = b.electrical_storage;
      o.electrical_storage = {
        ...(origB.electrical_storage || {}),
        type: "citylearn.energy_model.Battery",
        autosize: st.autosize,
        attributes: {
          ...(origB.electrical_storage?.attributes || {}),
          capacity: st.capacity,
          nominal_power: st.nominal_power,
          initial_soc: st.initial_soc,
          depth_of_discharge: st.depth_of_discharge,
          efficiency: st.efficiency,
          loss_coefficient: st.loss_coefficient,
          capacity_loss_coefficient: st.capacity_loss_coefficient,
        },
      };
      o.electrical_storage_phase_connection = st.phase_connection;
    } else {
      delete o.electrical_storage;
      delete o.electrical_storage_phase_connection;
    }

    if (b.chargers.length) {
      o.chargers = {};
      b.chargers.forEach((c) => {
        const cKey = c.id.replace(/\s+/g, "_");
        const origC = origB.chargers?.[cKey] || {};
        o.chargers[cKey] = {
          ...origC,
          type: "citylearn.electric_vehicle_charger.Charger",
          charger_simulation: c.file,
          attributes: {
            ...(origC.attributes || {}),
            nominal_power: c.max_charge,
            max_charging_power: c.max_charge,
            min_charging_power: c.min_charge,
            max_discharging_power: c.max_v2g,
            min_discharging_power: c.min_v2g,
            efficiency: c.efficiency,
            phase_connection: c.phase,
          },
        };
      });
    } else {
      delete o.chargers;
    }

    if (b.deferrables.length) {
      o.deferrable_appliances = {};
      b.deferrables.forEach((d) => {
        const dKey = d.id.replace(/\s+/g, "_");
        const origD = origB.deferrable_appliances?.[dKey] || {};
        o.deferrable_appliances[dKey] = {
          ...origD,
          type: "citylearn.energy_model.DeferrableAppliance",
          cycle_profiles_file: d.profiles,
          flexibility_schedule_file: d.schedule,
          attributes: {
            ...(origD.attributes || {}),
            trigger_threshold: d.threshold,
          },
        };
      });
    } else {
      delete o.deferrable_appliances;
    }

    const es = b.electrical_service;
    o.electrical_service = {
      ...(origB.electrical_service || {}),
      mode: es.mode,
      default_split: es.default_split,
      limits: {
        total: { import_kw: es.total_import_kw, export_kw: es.total_export_kw },
        per_phase: es.mode === "three_phase" ? es.per_phase : { L1: es.per_phase.L1 },
      },
      observations: es.observations,
    };
    buildings[key] = o;
  });

  const origEvs = base.electric_vehicles_def || {};
  const evs = {};
  config.evFleet.forEach((ev) => {
    const eKey = ev.id.replace(/\s+/g, "_");
    const origE = origEvs[eKey] || {};
    evs[eKey] = {
      ...origE,
      type: "citylearn.electric_vehicle.ElectricVehicle",
      include: true,
      battery: {
        ...(origE.battery || {}),
        attributes: {
          ...(origE.battery?.attributes || {}),
          capacity: ev.capacity,
          nominal_power: ev.power,
          initial_soc: ev.initSoc,
          depth_of_discharge: ev.dod ?? 0.9,
          efficiency: ev.eff ?? 0.92,
          loss_coefficient: ev.loss ?? 0.0,
        },
      },
    };
  });

  const agentSpec =
    config.controllerCategory === "none"
      ? base.agent
      : config.controllerCategory === "custom"
        ? { type: "citylearn.agents.base.Agent", attributes: {} }
        : { type: config.agentType, attributes: {} };

  const result = {
    ...base,
    random_seed: config.env.random_seed,
    interface: config.env.interface,
    central_agent: config.env.central_agent,
    seconds_per_time_step: config.env.seconds_per_time_step,
    simulation_start_time_step: config.env.simulation_start_time_step,
    simulation_end_time_step: config.env.simulation_end_time_step,
    start_date: config.env.start_date,
    topology_mode: config.env.topology_mode,
    render_mode: config.env.render_mode,
    render_file_format: config.env.render_file_format,
    community_market: config.env.community_market,
    demand_response: {
      ...(base.demand_response || {}),
      enabled: config.env.demand_response.enabled,
      requests_file: config.env.demand_response.requests_file,
      baseline_window_seconds: config.env.demand_response.baseline_window_seconds,
    },
    robustness: config.env.robustness.enabled
      ? {
          ...(base.robustness || {}),
          enabled: true,
          events_file: config.env.robustness.events_file,
          modules: {
            observations: { enabled: config.env.robustness.observations },
            forecasts: { enabled: config.env.robustness.forecasts },
            actions: { enabled: config.env.robustness.actions },
            assets: { enabled: config.env.robustness.assets },
          },
        }
      : { enabled: false },
    observation_bundles:
      config.env.interface === "entity" ? config.env.observation_bundles : base.observation_bundles,
    derived_forecasts:
      config.env.interface === "entity"
        ? { load_pv_method: config.env.derived_load_pv_method }
        : base.derived_forecasts,
    electric_vehicles_def: evs,
    buildings,
  };

  if (agentSpec !== undefined) result.agent = agentSpec;
  if (config.controllerCategory !== "none") {
    result.reward_function = { type: config.rewardType, attributes: {} };
  } else if (base.reward_function !== undefined) {
    result.reward_function = base.reward_function;
  }

  return result;
}
