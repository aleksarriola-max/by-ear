plugins { id("com.android.application") }

// The app carries the same files the website runs: no second copy of the guide to keep in step.
val pages = tasks.register<Sync>("pages") {
    from(rootDir.resolve("..")) { include("web/glasses.html", "web/eyes.js", "web/find.js", "web/seven.js", "web/voice.json", "web/fonts/**", "src/**", "vendor/vision/**") }
    into(layout.buildDirectory.dir("pages"))
}

android {
    namespace = "org.byear.glasses"
    compileSdk = 37
    defaultConfig {
        applicationId = "org.byear.glasses"; minSdk = 31; targetSdk = 36; versionCode = 1; versionName = "0.1"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        // 0 is the toolkit's developer mode. A released app gets its own two values from the Wearables Developer Center.
        manifestPlaceholders["mwdat_application_id"] = "0"; manifestPlaceholders["mwdat_client_token"] = "0"
        buildConfigField("String", "SERVER", "\"${providers.gradleProperty("byear.server").getOrElse("")}\"")
    }
    buildFeatures { buildConfig = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("pages").get().asFile)
    androidResources { noCompress += listOf("task", "wasm") }
}
tasks.named("preBuild") { dependsOn(pages) }

dependencies {
    implementation("androidx.activity:activity-ktx:1.13.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.11.1")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("com.meta.wearable:mwdat-core:1.2.0")
    implementation("com.meta.wearable:mwdat-camera:1.2.0")
    debugImplementation("com.meta.wearable:mwdat-mockdevice:1.2.0")
    androidTestImplementation("com.meta.wearable:mwdat-mockdevice:1.2.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test:rules:1.7.0")
}
