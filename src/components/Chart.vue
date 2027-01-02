<script>
import VueApexCharts from 'vue3-apexcharts';

export default {
  name: 'ChartComponent',
  components: {
    apexchart: VueApexCharts,
  },
  props: {
    type: {
      type: String,
      default: 'line',
    },
    series: {
      type: Array,
      default: () => [],
    },
    categories: {
      type: Array,
      default: () => [],
    },
    color: {
      type: String,
      default: '#ff6200',
    },
  },
  computed: {
    chartOptions() {
      const formatRupiah = (value) =>
        `Rp${Number(value ?? 0).toLocaleString('id-ID')}`;

      return {
        chart: {
          height: 300,
          type: this.type,
          fontFamily: 'Poppins, sans-serif',
          toolbar: {
            show: false,
          },
          zoom: {
            enabled: false,
          },
        },
        colors: [this.color],
        dataLabels: {
          enabled: false,
        },
        stroke: {
          curve: 'straight',
          width: 2,
        },
        xaxis: {
          categories: this.categories,
        },
        yaxis: {
          labels: {
            formatter: formatRupiah,
          },
        },
        tooltip: {
          y: {
            formatter: formatRupiah,
          },
        },
        noData: {
          text: 'Belum ada data',
        },
      };
    },
  },
};
</script>

<template>
  <div>
    <apexchart
      :type="type"
      height="300"
      :series="series"
      :options="chartOptions"
    />
  </div>
</template>