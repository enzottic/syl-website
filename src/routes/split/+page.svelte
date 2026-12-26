<script lang="ts">
    import { onMount } from 'svelte';
    import AppStoreBadge from '$lib/components/AppStoreBadge.svelte';
    import Seo from '$lib/components/Seo.svelte';
    import { formatAmount, formatDay, readSplitLink, type SplitLink } from '$lib/split';

    // Stays empty until the browser has read the link, so the prerendered page shows no error.
    let link = $state<SplitLink>();

    function readLink() {
        link = readSplitLink(window.location.href);
    }

    onMount(readLink);
</script>

<svelte:window onhashchange={readLink} />

<Seo title="Split expense" description="An expense was split with you." noindex />

<main>
    {#if link?.status === 'valid'}
        {@const split = link.split}
        <header>
            <p class="secondary">An expense was split with you</p>
            <h1>{split.name}</h1>
            <p class="secondary">{formatAmount(split.total, split)} · {formatDay(split.day)}</p>
        </header>

        <dl>
            {#each split.shares as share (share.id)}
                <div>
                    <dt>{share.name}</dt>
                    <dd>{formatAmount(share.amount, split)}</dd>
                </div>
            {/each}
            <div class="payer">
                <dt>Person who paid</dt>
                <dd>{formatAmount(split.payerShare, split)}</dd>
            </div>
        </dl>

        <div class="get-app">
            <AppStoreBadge />
            <p>Already have Syl? Open this link on your iPhone, iPad or Mac to add your share.</p>
        </div>

        <p class="fine-print">
            These details are stored in the link itself. They aren't sent to our server.
        </p>
    {:else if link?.status === 'newer'}
        <header>
            <h1>This link needs a newer version of Syl</h1>
            <p class="secondary">Update Syl, then open the link again.</p>
        </header>

        <div class="get-app">
            <AppStoreBadge />
        </div>
    {:else if link?.status === 'invalid'}
        <header>
            <h1>This isn't a valid split link</h1>
            <p class="secondary">Part of it may be missing. Ask the person who sent it to send it again.</p>
        </header>
    {:else if link?.status === 'missing'}
        <header>
            <h1>There's no split here</h1>
            <p class="secondary">To see a shared expense, open the full link you were sent.</p>
        </header>
    {/if}

    <noscript>
        <p class="secondary">Turn on JavaScript to see this split.</p>
    </noscript>
</main>

<style>
    main {
        box-sizing: border-box;
        width: 100%;
        max-width: 512px;
        margin: 0 auto;
        padding: 2rem 1rem 4rem;
        display: flex;
        flex-direction: column;
        gap: 2rem;
        line-height: 1.4;
    }

    p,
    dl,
    dd {
        margin: 0;
    }

    header {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
    }

    h1 {
        margin: 0;
        font-size: 2.25rem;
        line-height: 1.15;
        overflow-wrap: anywhere;
    }

    .secondary,
    .payer,
    .get-app,
    .fine-print {
        color: rgba(232, 233, 237, 0.7);
    }

    dl {
        padding: 0.25rem 1.25rem;
        border-radius: 20px;
        background: #17181c;
    }

    dl div {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.8rem 0;
    }

    dl div + div {
        border-top: 1px solid rgba(255, 255, 255, 0.08);
    }

    dt,
    dd {
        min-width: 0;
        overflow-wrap: anywhere;
    }

    dd {
        flex-shrink: 0;
        max-width: 65%;
        font-weight: 600;
        text-align: right;
    }

    .payer dd {
        font-weight: inherit;
    }

    .get-app {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.8rem;
        font-size: 0.9rem;
        text-align: center;
    }

    .fine-print {
        font-size: 0.75rem;
        text-align: center;
    }
</style>
