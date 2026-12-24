<script lang="ts">
  import Zahl from "./Zahl.svelte";
  let { name, wert, einheit = "" }: { name: string; wert: string; einheit?: string } = $props();
</script>

<div class="zeile"><span>{name}</span><Zahl {wert} {einheit} /></div>
