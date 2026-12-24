<script lang="ts">
  let { wert, einheit = "", gross = false }: { wert: string; einheit?: string; gross?: boolean } = $props();
</script>

<span class="zahl" class:gross><b>{wert}</b> {einheit}</span>
