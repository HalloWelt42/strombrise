<script lang="ts">
  let { code }: { code: string } = $props();
</script>

<i class="fa" aria-hidden="true">{String.fromCharCode(parseInt(code, 16))}</i>
