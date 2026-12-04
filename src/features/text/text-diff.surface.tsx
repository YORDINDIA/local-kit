import { registerSurface, type FeatureSurface } from "../../core/ui-contract";
import { DiffStudioSurface } from "../developer/diff-checker.surface";

const TextDiffSurface: FeatureSurface = (props) => <DiffStudioSurface {...props} />;
TextDiffSurface.managesOptions = true;
registerSurface("text-diff", TextDiffSurface, { managesOptions: true });
export default TextDiffSurface;
