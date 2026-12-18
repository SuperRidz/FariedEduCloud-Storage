// ======================================
// 1. KONFIGURASI SUPABASE
// ======================================

const SUPABASE_URL = "https://xwxumvfzrrcsffngrevt.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_e01siZCnXva-ldyvg6sTDw_XuxtaTJz";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// ======================================
// 2. DAFTAR BUCKET DAN FOLDER
// ======================================

const buckets = [
    {
        name: "bucket-akademik",
        folders: [
            "Data_Mahasiswa",
            "Data_Nilai",
            "Kartu_Rencana_Studi",
            "Transkrip_Nilai"
        ]
    },
    {
        name: "bucket-dosen",
        folders: [
            "Data_Dosen",
            "RPS",
            "Materi_Pengajaran"
        ]
    },
    {
        name: "bucket-materi",
        folders: [
            "Materi_Kuliah",
            "Modul_Pembelajaran",
            "Presentasi"
        ]
    },
    {
        name: "bucket-administrasi",
        folders: [
            "Surat_Keterangan",
            "Surat_Keputusan",
            "Dokumen_Administrasi"
        ]
    },
    {
        name: "bucket-arsip",
        folders: [
            "Arsip_Akademik",
            "Arsip_Nilai",
            "Arsip_Dokumen"
        ]
    }
];

let selectedBucket = null;
let selectedFolder = "";

// ======================================
// 3. MENAMPILKAN DAFTAR BUCKET
// ======================================

function renderBuckets() {
    const bucketList = document.getElementById("bucketList");

    bucketList.innerHTML = "";

    buckets.forEach(bucket => {
        const item = document.createElement("div");

        item.className = "bucket-item";
        item.textContent = "📁 " + bucket.name;

        item.addEventListener("click", () => {
            selectedBucket = bucket.name;
            selectedFolder = "";

            document.querySelectorAll(".bucket-item")
                .forEach(el => el.classList.remove("active"));

            item.classList.add("active");

            showBucket();
        });

        bucketList.appendChild(item);
    });

    document.getElementById("totalBucket").textContent = buckets.length;
}

// ======================================
// 4. MEMBUKA BUCKET
// ======================================

function showBucket() {
    const bucket = buckets.find(
        item => item.name === selectedBucket
    );

    document.getElementById("bucketTitle").textContent =
        selectedBucket;

    document.getElementById("bucketDescription").textContent =
        "Folder dan dokumen dalam " + selectedBucket;

    renderFolders(bucket.folders);
    loadFiles();
}

// ======================================
// 5. MENAMPILKAN FOLDER
// ======================================

function renderFolders(folders) {
    const folderList = document.getElementById("folderList");

    folderList.innerHTML = "";

    const root = document.createElement("div");
    root.className = "folder-item";
    root.textContent = "📂 Semua Folder";

    root.addEventListener("click", () => {
        selectedFolder = "";
        loadFiles();
    });

    folderList.appendChild(root);

    folders.forEach(folder => {
        const item = document.createElement("div");

        item.className = "folder-item";
        item.textContent = "📁 " + folder;

        item.addEventListener("click", () => {
            selectedFolder = folder;
            loadFiles();
        });

        folderList.appendChild(item);
    });
}

// ======================================
// 6. MEMBACA FILE DARI SUPABASE
// ======================================

async function loadFiles() {
    if (!selectedBucket) return;

    const fileList = document.getElementById("fileList");

    fileList.innerHTML = "<p>Memuat file...</p>";

    const { data, error } = await supabaseClient
        .storage
        .from(selectedBucket)
        .list(selectedFolder, {
            limit: 100,
            sortBy: { column: "name", order: "asc" }
        });

    if (error) {
        fileList.innerHTML =
            "<p>Gagal memuat file: " + error.message + "</p>";
        return;
    }

    const files = data.filter(file => file.id !== null);

    if (files.length === 0) {
        fileList.innerHTML = "<p>Belum ada file di folder ini.</p>";
        updateTotalFiles();
        return;
    }

    fileList.innerHTML = "";

    files.forEach(file => {
        const item = document.createElement("div");

        item.className = "file-item";
        item.textContent = "📄 " + file.name;

        fileList.appendChild(item);
    });

    updateTotalFiles();
}

// ======================================
// 7. UPLOAD FILE
// ======================================

document.getElementById("uploadFile").addEventListener("click", () => {
    if (!selectedBucket) {
        alert("Pilih bucket terlebih dahulu!");
        return;
    }

    document.getElementById("fileInput").click();
});

document.getElementById("fileInput").addEventListener("change", async function () {
    const files = Array.from(this.files);

    if (!selectedBucket || files.length === 0) return;

    for (const file of files) {
        const filePath = selectedFolder
            ? `${selectedFolder}/${file.name}`
            : file.name;

        const { error } = await supabaseClient
            .storage
            .from(selectedBucket)
            .upload(filePath, file, {
                upsert: true
            });

        if (error) {
            alert("Gagal upload " + file.name + ": " + error.message);
            this.value = "";
            return;
        }
    }

    alert("Upload file berhasil!");

    this.value = "";
    loadFiles();
});

// ======================================
// 8. PENCARIAN FILE
// ======================================

document.getElementById("searchInput").addEventListener("input", async function () {
    const keyword = this.value.toLowerCase().trim();

    if (!selectedBucket) return;

    const fileList = document.getElementById("fileList");
    fileList.innerHTML = "<p>Mencari file...</p>";

    const bucket = buckets.find(
        item => item.name === selectedBucket
    );

    const foldersToSearch = selectedFolder
        ? [selectedFolder]
        : ["", ...bucket.folders];

    let results = [];

    for (const folder of foldersToSearch) {
        const { data, error } = await supabaseClient
            .storage
            .from(selectedBucket)
            .list(folder, { limit: 100 });

        if (error) {
            fileList.innerHTML =
                "<p>Gagal mencari file: " + error.message + "</p>";
            return;
        }

        const found = (data || [])
            .filter(file => file.id !== null)
            .filter(file => file.name.toLowerCase().includes(keyword))
            .map(file => ({
                name: file.name,
                folder: folder
            }));

        results = results.concat(found);
    }

    fileList.innerHTML = "";

    if (results.length === 0) {
        fileList.innerHTML = "<p>File tidak ditemukan.</p>";
        return;
    }

    results.forEach(file => {
        const item = document.createElement("div");

        item.className = "file-item";
        item.textContent =
            "📄 " + file.name +
            " — Folder: " + (file.folder || "Root");

        fileList.appendChild(item);
    });
});

// ======================================
// 9. MENGHITUNG TOTAL FILE
// ======================================

async function updateTotalFiles() {
    let total = 0;

    for (const bucket of buckets) {
        const folders = ["", ...bucket.folders];

        for (const folder of folders) {
            const { data, error } = await supabaseClient
                .storage
                .from(bucket.name)
                .list(folder, { limit: 100 });

            if (!error && data) {
                total += data.filter(file => file.id !== null).length;
            }
        }
    }

    document.getElementById("totalFile").textContent = total;
}

// ======================================
// 10. JALANKAN APLIKASI
// ======================================

renderBuckets();
