<script lang="ts">
  import type { Ersatz } from "../typen";
  import Kennzeichen from "./Kennzeichen.svelte";
  import Zahl from "./Zahl.svelte";
  let { name, wert, einheit = "", alter, ersatz }: { name: string; wert: string; einheit?: string; alter?: number | null; ersatz?: Ersatz } = $props();
</script>

<div class="zeile"><span>{name} <Kennzeichen {alter} {ersatz} /></span><Zahl {wert} {einheit} /></div>
