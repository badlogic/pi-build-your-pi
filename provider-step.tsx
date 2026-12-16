// "Build your Pi"'s provider step: a few big choices (Claude, ChatGPT, GitHub Copilot; any other through Pi's add
// sheet), then that provider's sign-in right here, and the provider made in Global as soon as the sign-in finished:
// no sheet, no make step, no second press.

import { Button } from "@earendil-works/elanor-react";
import { BACKGROUND_CONTEXT, type WorkspaceId } from "@earendil-works/p4/v1";
import { flowOf } from "@earendil-works/p4/v1/auth";
import { BUILT_IN_PROVIDERS, builtInKindOf, ModelProviderV4 } from "@earendil-works/p4/v1/providers";
import { AddThing, useMakeIn, useMessages } from "@earendil-works/p4/v1/web";
import { SignInForm } from "@earendil-works/p4/v1/web/auth";
import { useState } from "react";
import styles from "./concepts.module.css";
import { messages } from "./plugin.ts";

/** The choices offered first, by pi-ai's provider type, with the words people know them by. */
const CHOICES = [
	{ providerType: "anthropic", label: "Claude" },
	{ providerType: "openai-codex", label: "ChatGPT" },
	{ providerType: "github-copilot", label: "GitHub Copilot" },
] as const;

/** The provider step's choices and sign-in; the made provider shows up in Global by itself. */
export function ProviderStep({ pi }: { readonly pi: WorkspaceId }) {
	const { t } = useMessages(messages);
	const makeIn = useMakeIn();
	const [picked, setPicked] = useState<string>();
	const [other, setOther] = useState(false);
	const [failed, setFailed] = useState<string>();
	const provider = BUILT_IN_PROVIDERS.find((entry) => entry.providerType === picked);
	const Kind = picked === undefined ? undefined : builtInKindOf(picked);
	if (provider !== undefined && Kind !== undefined)
		return (
			<div className={styles.signIn}>
				<SignInForm
					flow={flowOf(Kind)}
					name={provider.name}
					onDone={(attempt) => {
						makeIn(pi, Kind, { name: provider.name, input: { attempt } }, BACKGROUND_CONTEXT).catch((error: unknown) =>
							setFailed(String(error)),
						);
					}}
				/>
				{failed === undefined ? null : <p className={styles.failed}>{failed}</p>}
				<Button hierarchy="tertiary" onClick={() => setPicked(undefined)}>
					{t("back")}
				</Button>
			</div>
		);
	return (
		<div className={styles.actions}>
			{CHOICES.map((choice) => (
				<Button key={choice.providerType} onClick={() => setPicked(choice.providerType)}>
					{choice.label}
				</Button>
			))}
			<Button hierarchy="secondary" onClick={() => setOther(true)}>
				{t("otherProvider")}
			</Button>
			{other ? (
				<AddThing kind={ModelProviderV4} onAdded={() => setOther(false)} onClose={() => setOther(false)} workspace={pi} />
			) : null}
		</div>
	);
}
