import { registerSurface, type FeatureSurface } from "../../core/ui-contract";
import { PlaygroundStudioSurface } from "./html-playground.surface";

const CssPlaygroundSurface: FeatureSurface = (props) => <PlaygroundStudioSurface {...props} />;
CssPlaygroundSurface.managesOptions = true;
registerSurface("css-playground", CssPlaygroundSurface, { managesOptions: true });
export default CssPlaygroundSurface;
