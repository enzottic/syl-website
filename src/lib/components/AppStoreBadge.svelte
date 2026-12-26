<script lang="ts">
    import appStoreBadge from '$lib/images/app-store-badge.svg';

    const APP_STORE_URL = 'https://apps.apple.com/us/app/syl-personal-expense-tracker/id6777494304';
</script>

<a class="app-store-badge" href={APP_STORE_URL}>
    <img src={appStoreBadge} alt="Download on the App Store" />
</a>

<style>
    .app-store-badge {
        display: inline-block;
        margin-top: 0.5rem;
    }

    .app-store-badge img {
        display: block;
        height: 54px;
        width: auto;
    }
</style>
