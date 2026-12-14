import { WORKFLOW_STEPS } from "../../../studio/model/presets.js";
import { WorkflowChooser } from "./WorkflowChooser.jsx";
import { SchemaLoadStep } from "./SchemaLoadStep.jsx";
import { NameTimeStep } from "./NameTimeStep.jsx";
import { ScenariosStep } from "./ScenariosStep.jsx";
import { BuildingsStep } from "./BuildingsStep.jsx";
import { EvsStep } from "./EvsStep.jsx";
import { ControllerStep } from "./ControllerStep.jsx";
import { GenerateStep } from "./GenerateStep.jsx";

export function SimulationWizard({
  workflow,
  stepId,
  schemaLoaded,
  config,
  onChangeConfig,
  onGoStep,
  onStartGenerate,
  onStartSchema,
  onChooseBenchmark,
  onImportSchemaFile,
  onLoadSampleSchema,
  onResetSchema,
  onStartBlankSchema,
  onNotify,
  onOpenResults,
}) {
  if (stepId === "start") {
    return (
      <main className="studio-main">
        <WorkflowChooser
          onStartGenerate={onStartGenerate}
          onStartSchema={onStartSchema}
          onChooseBenchmark={onChooseBenchmark}
        />
      </main>
    );
  }

  const steps = WORKFLOW_STEPS[workflow] || WORKFLOW_STEPS.generate;
  const idx = steps.findIndex((s) => s.id === stepId);
  const stepTag = `Step ${idx + 1} of ${steps.length}`;

  return (
    <main className="studio-main">
      {stepId === "schema-load" && (
        <SchemaLoadStep
          stepTag={stepTag}
          config={config}
          schemaLoaded={schemaLoaded}
          onImportSchemaFile={onImportSchemaFile}
          onLoadSampleSchema={onLoadSampleSchema}
          onResetSchema={onResetSchema}
          onStartBlankSchema={onStartBlankSchema}
          onBack={() => onGoStep("start")}
          onNext={() => onGoStep("name")}
        />
      )}

      {stepId === "name" && (
        <NameTimeStep
          stepTag={stepTag}
          backLabel={workflow === "schema" ? "← Back: Schema" : "← Change workflow"}
          config={config}
          onChange={onChangeConfig}
          onBack={() => onGoStep(workflow === "schema" ? "schema-load" : "start")}
          onNext={() => onGoStep("scenarios")}
        />
      )}

      {stepId === "scenarios" && (
        <ScenariosStep
          stepTag={stepTag}
          config={config}
          onChange={onChangeConfig}
          onBack={() => onGoStep("name")}
          onNext={() => onGoStep("buildings")}
        />
      )}

      {stepId === "buildings" && (
        <BuildingsStep
          stepTag={stepTag}
          workflow={workflow}
          config={config}
          onChange={onChangeConfig}
          onNotify={onNotify}
          onBack={() => onGoStep("scenarios")}
          onNext={() => onGoStep("evs")}
        />
      )}

      {stepId === "evs" && (
        <EvsStep
          stepTag={stepTag}
          workflow={workflow}
          config={config}
          onChange={onChangeConfig}
          onNotify={onNotify}
          onBack={() => onGoStep("buildings")}
          onNext={() => onGoStep("controller")}
        />
      )}

      {stepId === "controller" && (
        <ControllerStep
          stepTag={stepTag}
          workflow={workflow}
          config={config}
          onChange={onChangeConfig}
          onBack={() => onGoStep("evs")}
          onNext={() => onGoStep("generate")}
        />
      )}

      {stepId === "generate" && (
        <GenerateStep
          stepTag={stepTag}
          workflow={workflow}
          config={config}
          onJumpStep={onGoStep}
          onNotify={onNotify}
          onBack={() => onGoStep("controller")}
          onOpenResults={onOpenResults}
        />
      )}
    </main>
  );
}
