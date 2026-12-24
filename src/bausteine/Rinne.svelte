<script lang="ts">
  /** Eingelassener Balken; anteil von 0 bis 1 */
  let { anteil, farbe }: { anteil: number; farbe: string } = $props();
</script>

<span class="rinne" style:--w="{anteil * 100}%" style:--f={farbe}></span>
