// "Build your Pi" on the page: its app and texts.
import { defineFacet, Translations } from "@earendil-works/p4/v1";
import { appView, LayersIcon, pluginTitle } from "@earendil-works/p4/v1/web";
import { ConceptsAppView } from "./concepts.tsx";
import { BuildApp, buildPlugin, messages } from "./plugin.ts";

export default defineFacet((_host, self) => {
	pluginTitle(self, { plugin: buildPlugin.name, title: messages.message("plugin"), icon: LayersIcon });
	appView(self, { id: BuildApp, title: messages.message("conceptsApp"), icon: LayersIcon, component: ConceptsAppView });
	self.contribute(Translations, messages.translations);
});
