"use strict";

const login = document.getElementById("login");
const editor = document.getElementById("editor");
const form = document.getElementById("content-form");
const message = document.getElementById("message");
let content;
let revision;
const dashboardStatus = document.getElementById("dashboard-status");
const dashboardData = document.getElementById("dashboard-data");
const refreshDashboard = document.getElementById("refresh-dashboard");

async function loadDashboard() {
    refreshDashboard.disabled = true;
    dashboardData.hidden = true;
    dashboardStatus.className = "note";
    dashboardStatus.textContent = "Loading statistics...";
    try {
        const data = await request("/api/dashboard");
        const number = new Intl.NumberFormat();
        for (const [id, value] of Object.entries({
            "stat-visitors": data.visitors,
            "stat-demo": data.demo_players,
            "stat-buyers": data.buyers,
            "stat-videos": data.video_viewers,
        })) {
            document.getElementById(id).textContent = number.format(value);
        }
        const since = data.tracking_since
            ? `Audience tracking since ${new Date(data.tracking_since).toLocaleString()}.`
            : "No audience activity recorded yet. Tracking starts after visitors allow statistics.";
        document.getElementById("dashboard-period").textContent =
            `${since} ${number.format(data.paid_orders)} confirmed live game order(s) in total.`;
        const daily = document.getElementById("dashboard-daily");
        daily.replaceChildren();
        for (const day of data.daily.slice().reverse()) {
            const row = document.createElement("tr");
            for (const value of [day.day, day.visitors, day.demo_players, day.buyers, day.video_viewers]) {
                const cell = document.createElement("td");
                cell.textContent = typeof value === "number" ? number.format(value) : value;
                row.append(cell);
            }
            daily.append(row);
        }
        const videos = document.getElementById("dashboard-videos");
        videos.replaceChildren();
        const labels = new Map();
        for (const project of content.projects) {
            project.media.forEach((media, index) => {
                const video = /\.(mp4|webm|mov)(?:[?#]|$)/i.test(media) ? media : project.mediaVideos?.[media];
                if (video) labels.set(video, `${project.title} - video ${index + 1}`);
            });
        }
        for (const video of data.videos) {
            const item = document.createElement("li");
            item.textContent = `${labels.get(video.subject) || `Video - ${video.subject.split("/").pop()}`}: ${number.format(video.viewers)} viewer(s)`;
            videos.append(item);
        }
        if (!data.videos.length) {
            const item = document.createElement("li");
            item.textContent = "No video playback recorded yet.";
            videos.append(item);
        }
        dashboardStatus.textContent = `Updated ${new Date(data.updated_at).toLocaleString()}.`;
        dashboardData.hidden = false;
    } catch (error) {
        dashboardStatus.className = "error";
        dashboardStatus.textContent = error.message;
    } finally {
        refreshDashboard.disabled = false;
    }
}

refreshDashboard.addEventListener("click", loadDashboard);

async function loadWishlists() {
    const status = document.getElementById("wishlist-status");
    const list = document.getElementById("wishlist-counts");
    const refresh = document.getElementById("refresh-wishlist");
    refresh.disabled = true;
    status.textContent = "Loading wishlists...";
    list.replaceChildren();
    try {
        const counts = await request("/api/wishlist-counts");
        for (const [id, title] of [
            ["dimension-walker-continuation", "The Dimension Walker Continuation"],
            ["zombie-outbreak", "The Zombie Outbreak (2D)"],
            ["dimension-walker-va", "The Dimension Walker VA (3D)"],
            ["zombie-outbreak-va", "The Zombie Outbreak VA (3D)"],
        ]) {
            const item = document.createElement("li");
            item.textContent = `${title}: ${new Intl.NumberFormat().format(counts[id] ?? 0)}`;
            list.append(item);
        }
        status.textContent = "Wishlist counts updated.";
    } catch (error) {
        status.textContent = error.message;
    } finally {
        refresh.disabled = false;
    }
}

document.getElementById("refresh-wishlist").addEventListener("click", loadWishlists);

function showMessage(text, isError = false) {
    message.textContent = text;
    message.className = isError ? "error" : "success";
}

async function request(url, options) {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok) {
        const error = new Error(data.error || `Request failed (${response.status}).`);
        error.status = response.status;
        error.revision = data.revision;
        throw error;
    }
    return data;
}

function field(container, labelText, value, onChange, multiline = false) {
    const label = document.createElement("label");
    label.textContent = labelText;
    const input = document.createElement(multiline ? "textarea" : "input");
    input.value = value;
    input.addEventListener("input", () => onChange(input.value));
    label.append(input);
    container.append(label);
    return input;
}

function render() {
    const projects = document.getElementById("project-fields");
    projects.replaceChildren();

    content.projects.forEach((project) => {
        project.mediaVideos ||= {};
        const details = document.createElement("details");
        const summary = document.createElement("summary");
        summary.textContent = project.title;
        details.append(summary);
        field(details, "Title", project.title, (value) => { project.title = value; summary.textContent = value; });
        field(details, "Category", project.category, (value) => { project.category = value; });
        field(details, "Description", project.description, (value) => { project.description = value; }, true);
        const heading = document.createElement("h3");
        heading.textContent = "Images and videos";
        details.append(heading);
        const mediaList = document.createElement("ul");
        mediaList.className = "media-list";
        details.append(mediaList);
        const mediaNote = document.createElement("p");
        mediaNote.className = "note";
        mediaNote.textContent = "Files are public. Choose PNG, JPG, WebP, GIF, MP4, WebM or MOV; maximum 50 MB per file.";
        details.append(mediaNote);
        const uploadStatus = document.createElement("p");
        uploadStatus.className = "upload-status note";
        uploadStatus.setAttribute("role", "status");
        let uploading = false;

        function renderMedia() {
            mediaList.replaceChildren();
            project.media.forEach((url, index) => {
                const item = document.createElement("li");
                const isVideo = /\.(mp4|webm|mov)(?:[?#]|$)/i.test(url);
                const name = document.createElement("span");
                const fileName = url.split("/").pop().split("?")[0];
                name.textContent = /^[0-9a-f]{8}-[0-9a-f-]{27}\./i.test(fileName)
                    ? `Uploaded ${/\.(mp4|webm|mov)$/i.test(fileName) ? "video" : "image"} ${index + 1}`
                    : fileName;
                const remove = document.createElement("button");
                remove.type = "button";
                remove.className = "secondary";
                remove.textContent = "Remove";
                remove.disabled = uploading;
                remove.setAttribute("aria-label", `Remove ${name.textContent}`);
                remove.addEventListener("click", () => {
                    project.media.splice(index, 1);
                    delete project.mediaVideos[url];
                    renderMedia();
                });
                if (!isVideo && url.startsWith("https://")) {
                    const preview = document.createElement("img");
                    preview.src = url;
                    preview.alt = "";
                    preview.className = "media-preview";
                    item.append(preview);
                }
                item.append(name);
                if (!isVideo) {
                    const videoInput = document.createElement("input");
                    videoInput.type = "file";
                    videoInput.accept = ".mp4,.webm,.mov";
                    videoInput.hidden = true;
                    const videoButton = document.createElement("button");
                    videoButton.type = "button";
                    videoButton.className = "secondary";
                    videoButton.textContent = project.mediaVideos[url] ? "Replace video" : "Add video";
                    videoButton.setAttribute("aria-label", `${videoButton.textContent} for ${name.textContent}`);
                    videoButton.addEventListener("click", () => videoInput.click());
                    videoInput.addEventListener("change", async () => {
                        const file = videoInput.files[0];
                        if (!file) return;
                        if (!/\.(mp4|webm|mov)$/i.test(file.name) || !file.size || file.size > 50 * 1024 * 1024) {
                            showMessage("Choose a non-empty MP4, WebM or MOV video up to 50 MB.", true);
                            return;
                        }
                        const buttons = form.querySelectorAll("button");
                        buttons.forEach((button) => { button.disabled = true; });
                        uploading = true;
                        showMessage("Uploading video...");
                        try {
                            const ext = file.name.split(".").pop().toLowerCase();
                            const result = await request(`/api/upload?ext=${encodeURIComponent(ext)}`, { method: "POST", body: file });
                            project.mediaVideos[url] = result.url;
                            showMessage("Video uploaded. Save or publish to keep the pairing.");
                        } catch (error) {
                            showMessage(error.message, true);
                        } finally {
                            uploading = false;
                            buttons.forEach((button) => { button.disabled = false; });
                            renderMedia();
                        }
                    });
                    item.append(videoButton, videoInput);
                    if (project.mediaVideos[url]) {
                        const removeVideo = document.createElement("button");
                        removeVideo.type = "button";
                        removeVideo.className = "secondary";
                        removeVideo.textContent = "Remove video";
                        removeVideo.setAttribute("aria-label", `Remove video for ${name.textContent}`);
                        removeVideo.addEventListener("click", () => {
                            delete project.mediaVideos[url];
                            renderMedia();
                        });
                        item.append(removeVideo);
                    }
                }
                item.append(remove);
                mediaList.append(item);
            });
        }

        function addUploadButton(label, accepted, isApk = false) {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = accepted;
            input.multiple = !isApk;
            input.hidden = true;
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = label;
            button.addEventListener("click", () => input.click());
            input.addEventListener("change", async () => {
                const files = Array.from(input.files);
                if (!files.length) return;
                const allowed = isApk ? /\.(apk)$/i : /\.(png|jpe?g|webp|gif|mp4|webm|mov)$/i;
                const invalid = files.find((file) => !allowed.test(file.name) || !file.size || file.size > 50 * 1024 * 1024);
                if (invalid) {
                    const error = `${invalid.name}: choose a supported, non-empty file up to 50 MB.`;
                    uploadStatus.textContent = error;
                    showMessage(error, true);
                    input.value = "";
                    return;
                }
                if (!isApk && project.media.length + files.length > 100) {
                    const error = "A project can contain at most 100 images and videos.";
                    uploadStatus.textContent = error;
                    showMessage(error, true);
                    input.value = "";
                    return;
                }
                const buttons = form.querySelectorAll("button");
                buttons.forEach((item) => { item.disabled = true; });
                uploading = true;
                let uploaded = 0;
                uploadStatus.textContent = `Uploading ${files.length} file(s)...`;
                showMessage("Uploading files...");
                try {
                    for (const file of files) {
                        const ext = file.name.split(".").pop().toLowerCase();
                        const result = await request(`/api/upload?ext=${encodeURIComponent(ext)}`, { method: "POST", body: file });
                        if (isApk) {
                            project.downloadUrl = result.url;
                            apkUrl.value = result.url;
                        } else {
                            project.media.push(result.url);
                            renderMedia();
                        }
                        uploaded += 1;
                        uploadStatus.textContent = `Uploaded ${uploaded} of ${files.length} file(s).`;
                    }
                    uploadStatus.textContent = "Upload complete. Save or publish to update the project.";
                    showMessage(uploadStatus.textContent);
                } catch (error) {
                    uploadStatus.textContent = `${uploaded} of ${files.length} file(s) uploaded. ${error.message} Save the draft to keep successful uploads.`;
                    showMessage(uploadStatus.textContent, true);
                } finally {
                    uploading = false;
                    buttons.forEach((item) => { item.disabled = false; });
                    renderMedia();
                    input.value = "";
                }
            });
            details.append(button, input);
        }

        renderMedia();
        addUploadButton("Upload images and videos from PC", ".png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mov");
        details.append(uploadStatus);
        const apkUrl = field(details, "Free Android APK URL", project.downloadUrl, (value) => { project.downloadUrl = value; });
        addUploadButton("Upload free APK from PC", ".apk", true);
        field(details, "Hosted Godot web game HTTPS URL", project.playUrl, (value) => { project.playUrl = value; });
        projects.append(details);
    });
}

async function loadContent() {
    const data = await request("/api/content");
    content = data.content;
    revision = data.revision;
    render();
    login.hidden = true;
    editor.hidden = false;
    await loadDashboard();
    await loadWishlists();
}

login.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = login.querySelector("button");
    submit.disabled = true;
    try {
        const values = new FormData(login);
        await request("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: values.get("email"), password: values.get("password") }),
        });
        login.reset();
        await loadContent();
        showMessage("Signed in.");
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        submit.disabled = false;
    }
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const action = event.submitter?.value === "publish" ? "publish" : "save";
    const buttons = form.querySelectorAll("button");
    buttons.forEach((button) => { button.disabled = true; });
    showMessage(action === "publish" ? "Publishing..." : "Saving...");
    try {
        const result = await request(`/api/${action}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content, revision }),
        });
        revision = result.revision;
        showMessage(result.message);
    } catch (error) {
        if (error.revision) revision = error.revision;
        showMessage(error.message, true);
    } finally {
        buttons.forEach((button) => { button.disabled = false; });
    }
});

document.getElementById("logout").addEventListener("click", async () => {
    try {
        await request("/api/logout", { method: "POST" });
        editor.hidden = true;
        dashboardData.hidden = true;
        login.hidden = false;
        showMessage("Signed out.");
    } catch (error) {
        showMessage(error.message, true);
    }
});

loadContent().catch((error) => {
    login.hidden = false;
    if (error.status !== 401) showMessage(error.message, true);
});
