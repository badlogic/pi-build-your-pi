// "Build your Pi"'s configure steps, only what matters on each: the session defaults' model and folder, the AGENTS.md
// files' and the skills' switches. Each change is written at once to Global's thing (the one a first start made), as
// its Settings face writes it; nothing else of the face (its way up, its lock line, its note, Shared).

import { Button } from "@earendil-works/elanor-react";
import { BACKGROUND_CONTEXT, idOf, type ThingListRow, type WorkspaceId } from "@earendil-works/p4/v1";
import { ModelProviderV4 } from "@earendil-works/p4/v1/providers";
import { AgentsFilesKind, SkillsKind } from "@earendil-works/p4/v1/prompt";
import { CODING_TOOLS, CodingToolsKind } from "@earendil-works/p4/v1/tools";
import { SessionDefaultsKind } from "@earendil-works/p4/v1/sessions";
import {
	ErrorLine,
	RowList,
	SwitchRow,
	useAction,
	useMessages,
	useThing,
	useThings,
	useWorkspace,
	ValueRow,
	type WholeHold,
} from "@earendil-works/p4/v1/web";
import { useState } from "react";
import { ModelPicker, useSessionModels } from "@earendil-works/p4/v1/web/providers";
import { LocationPicker } from "@earendil-works/p4/v1/web/sessions";
import styles from "./concepts.module.css";
import { messages } from "./plugin.ts";

const DEFAULTS = ["defaults"] as const;
const AGENTS_FILES = ["serverGlobal", "machineGlobal", "workingFolder"] as const;
const SKILLS = ["user", "project"] as const;

/** The model and the folder new sessions start with. */
export function DefaultsRows({ pi }: { readonly pi: WorkspaceId }) {
	const { t } = useMessages(messages);
	const listed = useThings(pi, { kind: SessionDefaultsKind });
	const id = listed.kind === "ready" ? listed.rows.map((row) => idOf(SessionDefaultsKind, row)).find(Boolean) : undefined;
	const hold = useThing(SessionDefaultsKind, pi, id, DEFAULTS);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const action = useAction(held);
	const models = useSessionModels(pi, "new");
	if (held === undefined) return null;
	const edit = held.can.edit;
	const value = held.data.defaults;
	return (
		<div className={styles.rows}>
			<RowList>
				<ModelPicker
					models={models.kind === "ready" ? models.rows : undefined}
					onChange={edit === undefined ? undefined : (model) => void action.overlap((ctx) => edit.setFields({ model }, ctx))}
					value={value.model}
					variant="rows"
				/>
				<ValueRow
					control={
						<LocationPicker
							look="row"
							onChange={
								edit === undefined ? undefined : (location) => void action.overlap((ctx) => edit.setFields({ location }, ctx))
							}
							value={value.location}
							workspace={pi}
						/>
					}
					label={t("folder")}
				/>
			</RowList>
			<ErrorLine text={action.error} />
		</div>
	);
}

const TOOLS = ["disabled"] as const;

/** The coding tools agents get: each one's switch, with what it lets them do. */
export function ToolsRows({ pi }: { readonly pi: WorkspaceId }) {
	const { t } = useMessages(messages);
	const listed = useThings(pi, { kind: CodingToolsKind });
	const id = listed.kind === "ready" ? listed.rows.map((row) => idOf(CodingToolsKind, row)).find(Boolean) : undefined;
	const hold = useThing(CodingToolsKind, pi, id, TOOLS);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const action = useAction(held);
	if (held === undefined) return null;
	const switchTool = held.can.edit?.switchTool;
	return (
		<div className={styles.rows}>
			<RowList>
				{CODING_TOOLS.map((tool) => (
					<SwitchRow
						checked={!held.data.disabled.includes(tool)}
						description={t(`tool_${tool}_note`)}
						disabled={switchTool === undefined}
						key={tool}
						label={t(`tool_${tool}`)}
						onChange={(on) =>
							void action.overlap(async (ctx) => {
								await switchTool?.({ tool, on }, ctx);
							})
						}
					/>
				))}
			</RowList>
			<ErrorLine text={action.error} />
		</div>
	);
}

/** Which AGENTS.md files Pi reads. */
export function AgentsFilesRows({ pi }: { readonly pi: WorkspaceId }) {
	const { t } = useMessages(messages);
	const listed = useThings(pi, { kind: AgentsFilesKind });
	const id = listed.kind === "ready" ? listed.rows.map((row) => idOf(AgentsFilesKind, row)).find(Boolean) : undefined;
	const hold = useThing(AgentsFilesKind, pi, id, AGENTS_FILES);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const action = useAction(held);
	if (held === undefined) return null;
	const set = held.can.edit?.set;
	return (
		<div className={styles.rows}>
			<RowList>
				{AGENTS_FILES.map((name) => (
					<SwitchRow
						checked={held.data[name]}
						disabled={set === undefined}
						key={name}
						description={t(`agents_${name}_note`)}
						label={t(`agents_${name}`)}
						onChange={(on) => void action.overlap((ctx) => set === undefined ? Promise.resolve() : set({ [name]: on }, ctx))}
					/>
				))}
			</RowList>
			<ErrorLine text={action.error} />
		</div>
	);
}

/** Where Pi looks for skills. */
export function SkillsRows({ pi }: { readonly pi: WorkspaceId }) {
	const { t } = useMessages(messages);
	const listed = useThings(pi, { kind: SkillsKind });
	const id = listed.kind === "ready" ? listed.rows.map((row) => idOf(SkillsKind, row)).find(Boolean) : undefined;
	const hold = useThing(SkillsKind, pi, id, SKILLS);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const action = useAction(held);
	if (held === undefined) return null;
	const set = held.can.edit?.set;
	return (
		<div className={styles.rows}>
			<RowList>
				{SKILLS.map((name) => (
					<SwitchRow
						checked={held.data[name]}
						disabled={set === undefined}
						key={name}
						description={t(`skills_${name}_note`)}
						label={t(`skills_${name}`)}
						onChange={(on) => void action.overlap((ctx) => set === undefined ? Promise.resolve() : set({ [name]: on }, ctx))}
					/>
				))}
			</RowList>
			<ErrorLine text={action.error} />
		</div>
	);
}

const NO_READ = [] as const;

/**
 * Reset (for trying the walk-through again): removes Global's model providers, clears the session defaults' model and
 * folder, and turns every coding tool, AGENTS.md and skills switch back on (as a first start makes them). The machine stays: a
 * first start makes it too.
 */
export function ResetButton({ pi, onReset }: { readonly pi: WorkspaceId; readonly onReset: () => void }) {
	const { t } = useMessages(messages);
	const workspace = useWorkspace(pi, NO_READ);
	const move = workspace.kind === "ready" ? workspace.held.can.move : undefined;
	const providers = useThings(pi, { kind: ModelProviderV4 });
	const defaults = useThing(SessionDefaultsKind, pi, firstId(useThings(pi, { kind: SessionDefaultsKind }), SessionDefaultsKind), NO_READ);
	const agents = useThing(AgentsFilesKind, pi, firstId(useThings(pi, { kind: AgentsFilesKind }), AgentsFilesKind), NO_READ);
	const skills = useThing(SkillsKind, pi, firstId(useThings(pi, { kind: SkillsKind }), SkillsKind), NO_READ);
	const tools = useThing(CodingToolsKind, pi, firstId(useThings(pi, { kind: CodingToolsKind }), CodingToolsKind), NO_READ);
	const [busy, setBusy] = useState(false);
	const reset = async () => {
		setBusy(true);
		const ctx = BACKGROUND_CONTEXT;
		try {
			if (move !== undefined && providers.kind === "ready")
				for (const row of providers.rows) if (row.from === null) await move.removeThing({ thing: row.thing }, ctx);
			if (defaults.kind === "ready") await defaults.held.can.edit?.setFields({ model: null, location: null }, ctx);
			if (agents.kind === "ready")
				await agents.held.can.edit?.set({ serverGlobal: true, machineGlobal: true, workingFolder: true }, ctx);
			if (skills.kind === "ready") await skills.held.can.edit?.set({ user: true, project: true }, ctx);
			if (tools.kind === "ready")
				for (const tool of CODING_TOOLS) await tools.held.can.edit?.switchTool({ tool, on: true }, ctx);
		} finally {
			setBusy(false);
		}
		onReset();
	};
	return (
		<Button density="compact" disabled={busy} hierarchy="tertiary" onClick={() => void reset()}>
			{t("reset")}
		</Button>
	);
}

function firstId<K extends Parameters<typeof idOf>[0]>(hold: WholeHold<ThingListRow>, Kind: K) {
	return hold.kind === "ready" ? hold.rows.map((row) => idOf(Kind, row)).find(Boolean) : undefined;
}
