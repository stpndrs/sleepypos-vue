<script>
import VueApexCharts from 'vue3-apexcharts'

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
      default: () => [
        {
          name: 'Sales',
          data: [20, 50, 60, 70],
        },
      ],
    },
    categories: {
      type: Array,
      default: () => [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
      ],
    },
  },
  computed: {
    chartOptions() {
      return {
        chart: {
          height: 350,
          type: this.type,
          zoom: {
            enabled: false,
          },
        },
        dataLabels: {
          enabled: false,
        },
        stroke: {
          curve: 'straight',
        },
        xaxis: {
          categories: this.categories,
        },
      }
    },
  },
}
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