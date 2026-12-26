export {
  BRANDS,
  brandLogo,
  CATEGORIES,
  KINDS,
  PARTS,
  brandsIn,
  brandsOf,
  categoriesOf,
  exercisesOf,
  hasVideo,
  howToSteps,
  imageOf,
  modelsIn,
  modelsOf,
  partOf,
  partOfCombo,
  partsOf,
  pickerExercisesOf,
  sideVariants,
  type ExerciseKind,
  type MachineCategory,
  type MachineModel,
} from "./data";
export { officialBaseKg } from "./base-weights";
export { EQUIPMENT, equipmentOf, freeWeightExercises, isEquipment, type Equipment } from "./free-weight";
export { searchExercises, type ExerciseHit } from "./search";
export { machineExerciseOf, pickerExerciseOf, pickerLabel, smithVariants } from "./smith";

/** 세트 무게가 몸을 받쳐 주는 보조 무게라, 운동량을 몸무게에서 빼서 계산하는 종목. */
export function isAssisted(exercise: string) {
  return exercise === "어시스티드 풀업/딥";
}
