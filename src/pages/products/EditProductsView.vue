<script setup>
import Button from '@/components/Button.vue'
import InputText from '@/components/InputText.vue'
import SelectInput from '@/components/SelectInput.vue'
import { useToast } from '@/composables/useToast'
import axios from 'axios'
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const { addToast } = useToast()
const router = useRouter()
const route = useRoute()
const categories = ref(['makanan', 'minuman', 'paket'])
const units = ref(['pcs', 'pack'])

const errors = ref([])

const category = ref()
const unit = ref()
const name = ref()
const price = ref()
const images = ref()
const notes = ref()

async function fetchData() {
    await axios.get(`${import.meta.env.VITE_APP_API_URL}/products/${route.params.id}`)
        .then((a) => {
            const result = a.data.data.items;

            name.value = result.name
            unit.value = result.unit
            category.value = result.category
            price.value = result.price
            notes.value = result.notes
        }).catch((e) => {
            addToast(e.response.data.message, 'danger')
            console.error(e.response)
        })
}

onMounted(async () => {
    await fetchData()
})


async function submit() {
    await axios.put(`${import.meta.env.VITE_APP_API_URL}/products/${route.params.id}`, {
        name: name.value,
        price: price.value,
        unit: unit.value,
        category: category.value,
    })
        .then((a) => {
            addToast(a.data.message, 'success')
            router.push({ name: 'products-view' })
        })
        .catch(e => {
            if (e.status === 400) {
                errors.value = e.response.data.errors
            }
            addToast(e.response.data.message, 'danger')
            console.error(e.response)
        })
}

</script>

<template>
    <div>
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Edit Produk</h1>
                <p class="page-description">Edit produk penjualan</p>
            </div>
        </section>
        <section class="page-body">
            <form action="#" method="post" @submit.prevent="submit">
                <section class="form-body">
                    <div class="col">
                        <SelectInput label="Kategori Produk" v-model="category" :required="true"
                            placeholder="Pilih Kategori" :options="categories" :error="errors.category" />
                        <SelectInput label="Satuan Produk" v-model="unit" :required="true" placeholder="Pilih Satuan"
                            :options="units" :error="errors.unit" />
                        <InputText label="Nama Produk" v-model="name" :required="true" placeholder="Nama produk"
                            type="text" :error="errors.name" />
                    </div>
                    <div class="col">
                        <InputText label="Harga Produk" v-model="price" :required="true" placeholder="Harga produk"
                            type="number" :error="errors.price" />
                        <InputText label="Upload gambar Produk" v-model="images" :required="false"
                            placeholder="Upload gambar produk" type="file" :error="errors.images" />
                        <InputText label="Catatan Produk" v-model="notes" :required="false" placeholder="Catatan produk"
                            type="textarea" :error="errors.notes" />
                    </div>
                </section>
                <section class="form-footer">
                    <div class="btn-group">
                        <Button type="submit" variant="primary-solid">Simpan</Button>
                        <Button type="button" variant="border-primary"
                            @click="router.push({ name: 'products-view' })">Batalkan</Button>
                    </div>
                </section>
            </form>
        </section>
    </div>
</template>

<style scoped>
.form-body {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 15px;
}

@media (max-width: 991.98px) {
    .form-body {
        grid-template-columns: 1fr;
    }
}
</style>