import assert from "node:assert/strict";
import test from "node:test";
import {
  computeDurationEndStep,
  createBaseConfig,
  formatStepLabel,
} from "../src/studio/model/presets.js";
import { buildCityLearnSchema, parseImportedSchema } from "../src/studio/model/schema-io.js";
import {
  buildCliCommand,
  buildCommunityYaml,
  buildPythonRunner,
} from "../src/studio/model/generator-io.js";
import { inspectCsvText } from "../src/studio/model/csv-inspect.js";

test("parseImportedSchema and buildCityLearnSchema preserve untouched keys non-destructively", () => {
  const original = {
    root_directory: "/data/custom",
    seconds_per_time_step: 900,
    simulation_start_time_step: 0,
    simulation_end_time_step: 671,
    observations: { custom_obs: { active: true } },
    district_electrical_service: { enabled: true, limits: { import_kw: 40 } },
    buildings: {
      Building_1: {
        include: true,
        energy_simulation: "Building_1.parquet",
        weather: "weather.parquet",
        pricing: "pricing.parquet",
        carbon_intensity: "carbon.parquet",
        cooling_device: { type: "citylearn.energy_model.HeatPump", attributes: { nominal_power: 8 } },
        pv: { type: "citylearn.energy_model.PV", attributes: { nominal_power: 6, generation_mode: "absolute" } },
        electrical_storage: {
          type: "citylearn.energy_model.Battery",
          attributes: { capacity: 10, nominal_power: 5 },
        },
        electrical_storage_phase_connection: "L1",
        electrical_service: {
          mode: "three_phase",
          default_split: "balanced",
          limits: {
            total: { import_kw: 15, export_kw: 15 },
            per_phase: {
              L1: { import_kw: 5, export_kw: 5 },
              L2: { import_kw: 5, export_kw: 5 },
              L3: { import_kw: 5, export_kw: 5 },
            },
          },
        },
      },
    },
  };

  const imported = parseImportedSchema(original, "my_schema.json");
  assert.equal(imported.buildings.length, 1);
  assert.equal(imported.buildings[0].electrical_storage.phase_connection, "L1");

  // Mutate battery phase to L2 and enable PV resize
  imported.buildings[0].electrical_storage.phase_connection = "L2";
  imported.buildings[0].pv.nominal_power = 9.5;

  const exported = buildCityLearnSchema(imported);
  assert.equal(exported.root_directory, "/data/custom");
  assert.deepEqual(exported.observations, { custom_obs: { active: true } });
  assert.equal(exported.district_electrical_service.limits.import_kw, 40);
  assert.equal(exported.buildings.Building_1.cooling_device.attributes.nominal_power, 8);
  assert.equal(exported.buildings.Building_1.electrical_storage_phase_connection, "L2");
  assert.equal(exported.buildings.Building_1.pv.attributes.nominal_power, 9.5);
});

test("buildCommunityYaml and buildPythonRunner produce valid generator and runner outputs", () => {
  const cfg = createBaseConfig("mixed");
  const yaml = buildCommunityYaml(cfg);
  assert.match(yaml, /resolution_minutes: 15/);
  assert.match(yaml, /with_pv: 3/);
  assert.match(yaml, /demand_response:/);

  const py = buildPythonRunner(cfg, "generate");
  assert.match(py, /BusinessAsUsualAgent/);
  assert.match(py, /RBCSmartPolicy/);
  assert.match(py, /\.\/dataset\/schema\.json/);

  assert.match(buildCliCommand("generate", "synthetic"), /builder\.build community\.yaml/);
  assert.match(buildCliCommand("schema", "own"), /python run_simulation\.py/);
});

test("time step formatting, duration calculation and CSV inspection work accurately", () => {
  assert.equal(formatStepLabel(3600), "1 hour");
  assert.equal(formatStepLabel(900), "15 min");
  assert.equal(formatStepLabel(45), "45 sec");
  assert.equal(computeDurationEndStep(3600, "week"), 167);
  assert.equal(computeDurationEndStep(900, "month"), 2879);

  const meta = inspectCsvText("time_step,equipment_electric_power,solar_generation\n0,1.2,0.0\n1,1.4,0.5\n");
  assert.deepEqual(meta, { rows: 2, cols: 3, hasSolar: true });
});
