// "Build your Pi" (prototype): the Pi Roam logo builds itself, "This is your Pi", and a box draws itself under it:
// Global, the workspace around everything. Then the person's Pi fills it, one real thing at a time, each explained as
// it drops in: the machine it works on (this computer, there from the start), a model provider (Pi's real sign-in),
// then the things a first start made that the person only configures, each on its real Settings face: the session
// defaults (where on the machine Pi works, which model, how hard it thinks), the AGENTS.md files and the skills (read
// on this machine and on machines added later, each switch its own). The box draws what Global really holds: a block
// shows once its thing exists (and the defaults once they name a model and a folder), named as it is.

import { Button } from "@earendil-works/elanor-react";
import { type AnyKind, idOf, PI_WORKSPACE, type ThingListRow, type WorkspaceId } from "@earendil-works/p4/v1";
import { CodingApp } from "@earendil-works/p4/v1/coding";
import { MachineV1 } from "@earendil-works/p4/v1/environments";
import { AgentsFilesKind, SkillsKind } from "@earendil-works/p4/v1/prompt";
import { CodingToolsKind } from "@earendil-works/p4/v1/tools";
import { ModelProviderV4 } from "@earendil-works/p4/v1/providers";
import {
	AddThing,
	type AppProps,
	BuildIcon,
	ComputerIcon,
	ChatBubbleIcon,
	CodeIcon,
	DescriptionIcon,
	EditSquareIcon,
	FolderIcon,
	ManageDialog,
	SmartToyIcon,
	TerminalIcon,
	KeyIcon,
	LayersIcon,
	SettingsIcon,
	Settings,
	useLinks,
	useMessages,
	useThings,
	useWorkspace,
	type WholeHold,
} from "@earendil-works/p4/v1/web";
import { useNearestDefaults } from "@earendil-works/p4/v1/web/sessions";
import { type ComponentType, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import styles from "./concepts.module.css";
import { Logo } from "./logo.tsx";
import { ProviderStep } from "./provider-step.tsx";
import {
	EmbeddedSession,
	useAgent,
	useFirstSession,
	useMade,
	useProject,
	useProjectInstructions,
	useToolsHidden,
} from "./session-part.tsx";
import { AgentsFilesRows, DefaultsRows, ResetButton, SkillsRows, ToolsRows } from "./setup-rows.tsx";
import { messages } from "./plugin.ts";

/** The steps, in order. */
const STEPS = ["logo", "provider", "machine", "defaults", "tools", "agents", "skills", "workspaces", "session", "agent", "first", "hide", "make", "project", "projectThing", "share", "plugins"] as const;
type Step = (typeof STEPS)[number];

/** The person's things in Global, and the step that brings each in. */
type Own = "provider" | "machine" | "defaults" | "tools" | "agents" | "skills";
const OWN: Record<Own, { readonly icon: ComponentType; readonly step: Step }> = {
	provider: { icon: KeyIcon, step: "provider" },
	machine: { icon: ComputerIcon, step: "machine" },
	defaults: { icon: SettingsIcon, step: "defaults" },
	tools: { icon: TerminalIcon, step: "tools" },
	agents: { icon: DescriptionIcon, step: "agents" },
	skills: { icon: BuildIcon, step: "skills" },
};
const OWNS = Object.keys(OWN) as Own[];

/** What the app reads of Pi's workspace: where Global is for the reader. */
const INFO = ["info"] as const;

/** "Build your Pi": the logo, the box under it, and a card per step beside the box. */
export function ConceptsAppView(_props: AppProps) {
	const held = useWorkspace(PI_WORKSPACE, INFO);
	const info = held.kind === "ready" ? held.held.data.info : undefined;
	if (info === undefined) return null;
	return <Build pi={info.workspace} />;
}

function Build({ pi }: { readonly pi: WorkspaceId }) {
	const { t } = useMessages(messages);
	const links = useLinks();
	const [step, setStepState] = useState<Step>(stepInAddress);
	// Opened at a later step (`?step=`), the logo is shown built.
	const [built, setBuilt] = useState(step !== "logo");
	// A reset plays the logo again: a new run mounts it anew.
	const [run, setRun] = useState(0);
	// Each step change morphs the page from one screen to the next (the browser's view transitions: the logo, the
	// sentence, the box and the step's card glide to their new places); without them it just changes.
	const setStep = (to: Step) => {
		morph(() => setStepState(to));
		const address = new URL(location.href);
		address.searchParams.set("step", to);
		history.replaceState(history.state, "", address);
	};
	const own = useOwn(pi);
	// A thing's step first shows the thing big under its sentence; once that could be read (a provider: once it
	// exists), the thing moves down into the box and its settings fade in.
	const thing = OWNS.find((name) => OWN[name].step === step);
	const [placedAt, setPlacedAt] = useState<Step>();
	const placed = thing === undefined || placedAt === step;
	const providerMade = own.provider !== undefined;
	useEffect(() => {
		if (thing === undefined || step === "logo" || placedAt === step || (thing === "provider" && !providerMade)) return;
		// The header alone is read before the thing moves; what follows it comes with the settings.
		const timer = setTimeout(() => morph(() => setPlacedAt(step)), thing === "provider" ? 500 : readingMs(t(`${step}Text`)));
		return () => clearTimeout(timer);
	}, [thing, step, placedAt, providerMade, t]);
	const at = STEPS.indexOf(step);
	const reached = (from: Step) => at >= STEPS.indexOf(from);
	const next = () => setStep(STEPS[at + 1] ?? step);
	// Once a provider exists, the step says what just happened: the first thing in the person's Pi.
	const added = step === "provider" && own.provider !== undefined;
	// The defaults step is done once a model is chosen: then it says where that choice lives.
	const chosen = step === "defaults" && own.model !== undefined;
	// The blocks in the box: each reached thing that exists, the current step's once it moved down; side by side from
	// the left, in their order, no gap for one not there yet.
	// The session part: Global's label lit as workspaces are named; the session made on its step, its frame drawn in the
	// box and Global's things flowing into it; its agent big, then moved into it; then the session embedded.
	const session = useFirstSession(pi, reached("session"), t("sessionName"));
	const agentName = useAgent(pi, session);
	const [agentPlaced, setAgentPlaced] = useState(STEPS.indexOf(step) > STEPS.indexOf("agent"));
	const tools = useToolsHidden(pi, session);
	// What the agent made in the session (the make step's widget): its things living there.
	const made = useMade(pi, session);
	// The project part: a project made in Global with the defaults' folder, the session moved into it; instructions
	// added to the project only; the project shared.
	const defaultsNow = useNearestDefaults(pi);
	const folder =
		(defaultsNow.kind === "ready" ? defaultsNow.defaults?.location?.folder : undefined) ?? "/home";
	const { project, make: makeProject } = useProject(pi, session, folder, t("projectName"));
	const instructions = useProjectInstructions(pi, project, t("pirate"), t("instructionsName"));
	const [sharing, setSharing] = useState(false);
	// The steps that talk to the session: it on one side, the box on the other.
	const talking = (["first", "hide", "make", "project", "projectThing", "share", "plugins"] as readonly Step[]).includes(step);
	const line =
		added
			? t("providerAdded")
			: chosen
				? t("defaultsChosen")
				: step === "hide" && tools.hidden
					? t("hiddenText")
					: step === "make" && made !== undefined
						? t("madeText")
						: step === "project" && project !== undefined
							? t("projectMadeText")
							: step === "projectThing" && instructions.name !== undefined
								? t("projectThingMadeText")
								: step === "logo"
									? ""
									: t(`${step}Text`);
	const prefill =
		step === "first"
			? t("askTools")
			: step === "hide"
				? tools.hidden
					? t("askAgain")
					: ""
				: step === "make"
					? t("askWidget")
					: step === "projectThing" && instructions.name !== undefined
						? t("askPirate")
						: step === "plugins"
							? t("askPlugin")
							: "";
	useEffect(() => {
		if (step !== "agent" || agentPlaced || agentName === undefined) return;
		const timer = setTimeout(() => morph(() => setAgentPlaced(true)), readingMs(t("agentText")));
		return () => clearTimeout(timer);
	}, [step, agentPlaced, agentName, t]);
	const sessionShown = reached("session") && session !== undefined;
	const inBox = (name: Own) => reached(OWN[name].step) && own[name] !== undefined && (name !== thing || placed);
	const shown = OWNS.filter(inBox);
	// The session's frame: what came down into it (copies of Global's things, the project's instructions), what lives in
	// it (the widget its agent made, the agent).
	const sessionBox = (
		<div className={styles.sessionFrame}>
			<span className={styles.frameLabel}>
				<ChatBubbleIcon />
				{t("sessionLabel")}
			</span>
			<div className={styles.row}>
				<div className={styles.copies}>
					{shown.map((name, index) => {
						const Icon = OWN[name].icon;
						return (
							<span
								className={styles.flow}
								data-hidden={name === "tools" && tools.hidden ? "" : undefined}
								key={name}
								style={{ animationDelay: `${600 + index * 220}ms` }}
							>
								<Icon />
							</span>
						);
					})}
						{instructions.name === undefined ? null : (
							<span className={styles.flow}>
								<EditSquareIcon />
							</span>
						)}
				</div>
				<div className={styles.row}>
					{made === undefined ? null : <Block icon={CodeIcon} label={made} title={t("widgetLabel")} />}
					{agentPlaced && agentName !== undefined ? (
						<Block icon={SmartToyIcon} label={agentName} morph="thing-agent" title={t("agentLabel")} />
					) : null}
				</div>
			</div>
		</div>
	);
	return (
		<div
			className={styles.concepts}
			data-built={built ? "" : undefined}
			data-step={step}
			data-talking={talking ? "" : undefined}
		>
			<div className={styles.reset}>
				<ResetButton
					onReset={() => {
						setBuilt(false);
						setStep("logo");
						setRun((run) => run + 1);
					}}
					pi={pi}
				/>
			</div>
			<div className={styles.head}>
				<Logo built={built} className={styles.logo} key={run} onBuilt={() => setBuilt(true)} />
				<h1 className={styles.yours} data-shown={built ? "" : undefined}>
					{t("thisIsYourPi")}
				</h1>
				{/* The way on, under the sentence, once it and the box had their time to be read. */}
				{step === "logo" && built ? (
					<div className={styles.start}>
						<Button onClick={next}>{t("letsGo")}</Button>
					</div>
				) : null}
			</div>
			<div className={styles.body} data-shown={built ? "" : undefined}>
				<div className={styles.stage}>
					{/* Global draws itself once "This is your Pi" could be read; its things in a row that wraps, the session
					    below them, a frame of its own. Laid out, never placed: it fits any width. */}
					<div className={styles.frame} data-own="" data-shown={built ? "" : undefined}>
						<span className={styles.frameLabel} data-lit={step === "workspaces" ? "" : undefined}>
							<LayersIcon />
							{t("global")}
						</span>
						<div className={styles.row}>
							{shown.map((name) => (
								<Block
									icon={OWN[name].icon}
									key={name}
									label={own[name] ?? ""}
									morph={name === thing ? `thing-${name}` : undefined}
									title={t(name)}
								/>
							))}
						</div>
						{sessionShown ? (
							project === undefined ? (
								sessionBox
							) : (
								<div className={styles.sessionFrame} data-project="">
									<span className={styles.frameLabel}>
										<FolderIcon />
										{t("projectName")}
									</span>
									{instructions.name === undefined ? null : (
										<div className={styles.row}>
											<Block icon={EditSquareIcon} label={t("pirate")} title={instructions.name} />
										</div>
									)}
									{sessionBox}
								</div>
							)
						) : null}
					</div>
				</div>
				<div className={styles.panel}>
					{step === "logo" ? null : (
						<div className={styles.card} key={step}>
							<h2 className={styles.line}>{line}</h2>
							{added ? <p className={styles.caption}>{t("addMoreLater")}</p> : null}
							{chosen ? <p className={styles.caption}>{t("defaultsWhere")}</p> : null}
							{step === "agent" && !agentPlaced ? (
								<span className={styles.hero} style={{ viewTransitionName: "thing-agent" }}>
									<SmartToyIcon />
								</span>
							) : null}
							{step === "session" && sessionShown ? <p className={styles.caption}>{t("sessionMore")}</p> : null}
							{step === "hide" && tools.hidden ? <p className={styles.caption}>{t("hiddenMore")}</p> : null}
							{step === "make" && made !== undefined ? <p className={styles.caption}>{t("madeMore")}</p> : null}
							{step === "project" && project !== undefined ? <p className={styles.caption}>{t("projectMore")}</p> : null}
							{step === "projectThing" && instructions.name !== undefined ? (
								<p className={styles.caption}>{t("projectThingMore")}</p>
							) : null}
							{step === "share" ? <p className={styles.caption}>{t("shareMore")}</p> : null}
							{step === "plugins" ? <p className={styles.caption}>{t("pluginsMore")}</p> : null}
							{step === "project" && project === undefined && makeProject !== undefined ? (
								<div className={styles.actions}>
									<Button onClick={() => void makeProject()}>{t("makeProject")}</Button>
								</div>
							) : null}
							{step === "projectThing" && instructions.add !== undefined ? (
								<div className={styles.actions}>
									<Button onClick={instructions.add}>{t("addPirate")}</Button>
								</div>
							) : null}
							{step === "share" && project !== undefined ? (
								<div className={styles.actions}>
									<Button onClick={() => setSharing(true)}>{t("shareProject")}</Button>
								</div>
							) : null}
							{sharing && project !== undefined ? (
								<ManageDialog onClose={() => setSharing(false)} workspace={project} />
							) : null}
							{step === "hide" && !tools.hidden && tools.hide !== undefined ? (
								<div className={styles.actions}>
									<Button onClick={tools.hide}>{t("hideTools")}</Button>
								</div>
							) : null}
							{talking && session !== undefined ? <EmbeddedSession key={`${step}:${prefill}`} prefill={prefill} session={session} /> : null}
							{thing !== undefined && !placed ? (
								<span className={styles.hero} style={{ viewTransitionName: `thing-${thing}` }}>
									{(() => {
										const Icon = OWN[thing].icon;
										return <Icon />;
									})()}
								</span>
							) : null}
							{step === "provider" && !added ? <ProviderStep pi={pi} /> : null}
							{placed ? (
								<div className={styles.settle}>
									{step === "machine" ? <p className={styles.caption}>{t("machineMore")}</p> : null}
									{step === "tools" ? <p className={styles.caption}>{t("toolsMore")}</p> : null}
									{step === "skills" ? <p className={styles.caption}>{t("skillsMore")}</p> : null}
									{step === "defaults" ? <DefaultsRows pi={pi} /> : null}
									{step === "tools" ? <ToolsRows pi={pi} /> : null}
									{step === "agents" ? <AgentsFilesRows pi={pi} /> : null}
									{step === "skills" ? <SkillsRows pi={pi} /> : null}
								</div>
							) : null}
							<div className={styles.actions}>
								{step === "plugins" ? (
									session === undefined ? null : (
										<Button
											onClick={() => links.open({ kind: "workspace", workspace: session }, { kind: "app", app: CodingApp })}
										>
											{t("openCoding")}
										</Button>
									)
								) : step === "provider" && !added ? null : (
									<Button
										disabled={
											!placed ||
											(step === "defaults" && !chosen) ||
											(step === "session" && !sessionShown) ||
											(step === "agent" && !agentPlaced) ||
											(step === "hide" && !tools.hidden) ||
											(step === "project" && project === undefined) ||
											(step === "projectThing" && instructions.name === undefined)
										}
										onClick={next}
									>
										{t("next")}
									</Button>
								)}
								{at > 1 ? (
									<Button hierarchy="tertiary" onClick={() => setStep(STEPS[at - 1] ?? "logo")}>
										{t("back")}
									</Button>
								) : null}
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

/**
 * How long `text` stays before what follows it: a reading time at 200 words a minute (300 ms a word, an unhurried
 * reader's pace) plus a second to notice it appeared, at least two seconds.
 */
function readingMs(text: string): number {
	const words = text.split(/\s+/).filter(Boolean).length;
	return Math.max(2000, 1000 + words * 300);
}

/** Runs `change` as a view transition (the page morphing to its new state), or plainly where there is none. */
function morph(change: () => void) {
	const now = () => flushSync(change);
	if (document.startViewTransition === undefined || matchMedia("(prefers-reduced-motion: reduce)").matches) now();
	else document.startViewTransition(now);
}

/** The step the address names (`?step=provider`), else the first. */
function stepInAddress(): Step {
	const named = new URLSearchParams(location.search).get("step");
	return STEPS.find((step) => step === named) ?? "logo";
}

/** What Global holds of each of the person's things, named for its block; `undefined` while it holds none. */
function useOwn(pi: WorkspaceId): Partial<Record<Own | "model", string>> {
	const machines = names(useThings(pi, { kind: MachineV1 }));
	const providers = names(useThings(pi, { kind: ModelProviderV4 }));
	const defaults = useNearestDefaults(pi);
	const values = defaults.kind === "ready" ? defaults.defaults : undefined;
	const model = values?.model ?? null;
	const location = values?.location ?? null;
	return {
		machine: summary(machines),
		provider: summary(providers),
		// The defaults exist from the first start; no folder chosen means This device's home, as the defaults read it.
		defaults: model === null ? "No model yet" : `${model.model} · ${location === null ? "~" : lastPart(location.folder)}`,
		model: model === null ? undefined : model.model,
		tools: summary(names(useThings(pi, { kind: CodingToolsKind }))),
		agents: summary(names(useThings(pi, { kind: AgentsFilesKind }))),
		skills: summary(names(useThings(pi, { kind: SkillsKind }))),
	};
}

function names(hold: WholeHold<ThingListRow>): string[] {
	return hold.kind === "ready" ? hold.rows.filter((row) => !row.hidden).map((row) => row.name) : [];
}

/** The first name, and how many more. */
function summary(all: readonly string[]): string | undefined {
	const [first] = all;
	if (first === undefined) return undefined;
	return all.length === 1 ? first : `${first} +${all.length - 1}`;
}

function lastPart(folder: string): string {
	return folder.split(/[\\/]/).filter(Boolean).at(-1) ?? folder;
}

/** The session defaults' real face: the model (with its thinking) and the location. */
function DefaultsFace({ pi }: { readonly pi: WorkspaceId }) {
	const defaults = useNearestDefaults(pi);
	if (defaults.kind !== "ready" || defaults.thing === undefined) return null;
	return (
		<div className={styles.face}>
			<Settings manage={[]} target={{ kind: "thing", workspace: pi, thing: defaults.thing }} titled="host" />
		</div>
	);
}

/** The real Settings face of Global's thing of `Kind` (one a first start made): its switches. */
function FaceOf({ Kind, pi }: { readonly Kind: AnyKind; readonly pi: WorkspaceId }) {
	const listed = useThings(pi, { kind: Kind });
	const thing = listed.kind === "ready" ? listed.rows.map((row) => idOf(Kind, row)).find(Boolean) : undefined;
	if (thing === undefined) return null;
	return (
		<div className={styles.face}>
			<Settings manage={[]} target={{ kind: "thing", workspace: pi, thing }} titled="host" />
		</div>
	);
}

/** A thing as a block: its icon on a tile, what it is and its name under it; it drops in, or arrives by morph. */
function Block({
	icon: Icon,
	title,
	label,
	morph,
}: {
	readonly icon: ComponentType;
	readonly title: string;
	readonly label: string;
	/** The view transition name it shares with the big icon it was (the current step's thing): it arrives by morph. */
	readonly morph?: string;
}) {
	return (
		<div className={styles.thing} data-morph={morph === undefined ? undefined : ""}>
			<span className={styles.block} style={morph === undefined ? undefined : { viewTransitionName: morph }}>
				<Icon />
			</span>
			<span className={styles.thingTitle}>{title}</span>
			<span className={styles.thingLabel} title={label}>
				{label}
			</span>
		</div>
	);
}

