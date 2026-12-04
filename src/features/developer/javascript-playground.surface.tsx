import { registerSurface, type FeatureSurface } from "../../core/ui-contract";
import { PlaygroundStudioSurface } from "./html-playground.surface";

const JavascriptPlaygroundSurface: FeatureSurface = (props) => <PlaygroundStudioSurface {...props} />;
JavascriptPlaygroundSurface.managesOptions = true;
registerSurface("javascript-playground", JavascriptPlaygroundSurface, { managesOptions: true });
export default JavascriptPlaygroundSurface;
