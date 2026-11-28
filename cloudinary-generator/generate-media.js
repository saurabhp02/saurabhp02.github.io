
require("dotenv").config();

const cloudinary = require("cloudinary").v2;
const fs = require("fs");
const path = require("path");

// --------------------------------------------------
// CLOUDINARY CONFIGURATION
// --------------------------------------------------

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// --------------------------------------------------
// CLOUDINARY FOLDERS
// These paths must match your Cloudinary folders.
// --------------------------------------------------


const folders = [
  // HACKATHONS AND EXPO
  {
    name: "SIH 2026",
    path: "Portfolio/Hackathons and expo/SIH/SIH 26",
  },
  {
    name: "SIH 2025",
    path: "Portfolio/Hackathons and expo/SIH/SIH 25",
  },
  {
    name: "TXG Kohima",
    path: "Portfolio/Hackathons and expo/TxG Kohima",
  },
  {
    name: "Code For Nagaland",
    path: "Portfolio/Hackathons and expo/Code For Nagaland",
  },

  // ACHIEVEMENTS
  {
    name: "Code For Nagaland",
    path: "Portfolio/Achievements/Code For Nagaland",
  },
  {
    name: "Robo-GP",
    path: "Portfolio/Achievements/Robo-GP",
  },
  {
    name: "TxG Expo",
    path: "Portfolio/Achievements/TxG Expo",
  },
  {
    name: "UAV_Multirotot_NIELIT",
    path: "Portfolio/Achievements/UAV_Multirotot_NIELIT",
  },

  // LEADERSHIP
  {
    name: "Events Organised",
    path: "Portfolio/Leadership/Events_Organised",
  },

  // PROFILE
  {
    name: "Profile",
    path: "Portfolio/Profile",
  },

  // EXPERIENCE AND OUTREACH
  {
    name: "ElexoPlus Internship",
    path: "Portfolio/Experience_and_Outreach/ElexoPlus_Internship",
  },
  {
    name: "Sanchar Mitra",
    path: "Portfolio/Experience_and_Outreach/Sanchar_Mitra",
  },

  // EDUCATION
  {
    name: "Class 10",
    path: "Portfolio/Education/Class_10",
  },
  {
    name: "Class 12",
    path: "Portfolio/Education/Class_12",
  },
  {
    name: "NIT Nagaland",
    path: "Portfolio/Education/NIT_Nagaland",
  },

  // MAJOR PROJECTS
  {
    name: "Aerial Fire Recgonition",
    path: "Portfolio/Projects/Major/Aerial Fire Recgonition",
  },
  {
    name: "Fault Line Detector",
    path: "Portfolio/Projects/Major/Fault line detector",
  },
  {
    name: "MineSafe-X",
    path: "Portfolio/Projects/Major/MineSafe-X",
  },
  {
    name: "Osteoarthritis Detection",
    path: "Portfolio/Projects/Major/Oerthrities Detection",
  },

  // MINOR PROJECTS
  {
    name: "Quadcopter Drone",
    path: "Portfolio/Projects/Minor/Quadcopter_Drone",
  },
  {
    name: "Bluetooth RC Car",
    path: "Portfolio/Projects/Minor/Bluetooth RC Car",
  },
];

// --------------------------------------------------
// OUTPUT FILE
// Saves media.json and its file://-compatible script version above this folder.
// --------------------------------------------------

const outputPath = path.resolve(__dirname, "..", "media.json");
const scriptOutputPath = path.resolve(__dirname, "..", "media-data.js");

// --------------------------------------------------
// FETCH ALL ASSETS FROM A CLOUDINARY FOLDER
// --------------------------------------------------

async function getAssetsFromFolder(folderPath) {
  let allAssets = [];

  // -----------------------------------------------
  // FETCH IMAGES
  // -----------------------------------------------

  let nextCursor = null;

  do {
    const result = await cloudinary.api.resources_by_asset_folder(
      folderPath,
      {
        max_results: 500,
        next_cursor: nextCursor,
        resource_type: "image",
      }
    );

    allAssets = allAssets.concat(result.resources || []);

    nextCursor = result.next_cursor;
  } while (nextCursor);

  // -----------------------------------------------
  // FETCH VIDEOS
  // -----------------------------------------------

  nextCursor = null;

  do {
    const result = await cloudinary.api.resources_by_asset_folder(
      folderPath,
      {
        max_results: 500,
        next_cursor: nextCursor,
        resource_type: "video",
      }
    );

    allAssets = allAssets.concat(result.resources || []);

    nextCursor = result.next_cursor;
  } while (nextCursor);

  // -----------------------------------------------
  // REMOVE DUPLICATE ASSETS
  // -----------------------------------------------

  const uniqueAssets = [
    ...new Map(
      allAssets.map((asset) => [
        `${asset.resource_type}:${asset.public_id}`,
        asset,
      ])
    ).values(),
  ];

  console.log(`Assets returned by API: ${allAssets.length}`);
  console.log(`Unique assets after cleanup: ${uniqueAssets.length}`);
  console.log(`Duplicates removed: ${allAssets.length - uniqueAssets.length}`);

  return uniqueAssets;
}

// --------------------------------------------------
// MAIN MEDIA GENERATOR
// --------------------------------------------------

async function generateMediaJson() {
  try {
    // -----------------------------------------------
    // CHECK CLOUDINARY CREDENTIALS
    // -----------------------------------------------

    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      throw new Error(
        "Cloudinary credentials are missing. Check your .env file."
      );
    }

    let media = [];

    // -----------------------------------------------
    // PROCESS EACH CLOUDINARY FOLDER
    // -----------------------------------------------

    for (const folder of folders) {
      console.log("\n================================");
      console.log(`Checking folder: ${folder.path}`);
      console.log("================================");

      try {
        const assets = await getAssetsFromFolder(folder.path);

        console.log(`Found ${assets.length} unique media files.`);

        // -------------------------------------------
        // CONVERT ASSETS INTO PORTFOLIO FORMAT
        // -------------------------------------------

        const folderMedia = assets.map((asset) => ({
          name: folder.name,
          folder: folder.path,

          public_id: asset.public_id,
          secure_url: asset.secure_url,

          resource_type: asset.resource_type,
          format: asset.format,

          width: asset.width || null,
          height: asset.height || null,
          duration: asset.duration || null,

          created_at: asset.created_at,
        }));

        // -------------------------------------------
        // ADD TO COMPLETE MEDIA ARRAY
        // -------------------------------------------

        media = media.concat(folderMedia);

        // -------------------------------------------
        // COUNT IMAGES AND VIDEOS
        // -------------------------------------------

        const imageCount = folderMedia.filter(
          (item) => item.resource_type === "image"
        ).length;

        const videoCount = folderMedia.filter(
          (item) => item.resource_type === "video"
        ).length;

        console.log(`Images: ${imageCount}`);
        console.log(`Videos: ${videoCount}`);

      } catch (error) {
        console.error(
          `Could not read folder "${folder.path}": ${error.message}`
        );
      }
    }

    // -----------------------------------------------
    // FINAL DUPLICATE CLEANUP
    // Prevent duplicate entries across the complete
    // media.json file.
    // -----------------------------------------------

    const uniqueMedia = [
      ...new Map(
        media.map((item) => [
          `${item.folder}:${item.resource_type}:${item.public_id}`,
          item,
        ])
      ).values(),
    ];

    // -----------------------------------------------
    // WRITE FRESH MEDIA.JSON
    // Overwrites the previous generated file.
    // -----------------------------------------------

    fs.writeFileSync(
      outputPath,
      JSON.stringify(uniqueMedia, null, 2),
      "utf8"
    );
    fs.writeFileSync(
      scriptOutputPath,
      `window.PORTFOLIO_MEDIA = ${JSON.stringify(uniqueMedia, null, 2)};\n`,
      "utf8"
    );

    // -----------------------------------------------
    // FINAL SUMMARY
    // -----------------------------------------------

    const totalImages = uniqueMedia.filter(
      (item) => item.resource_type === "image"
    ).length;

    const totalVideos = uniqueMedia.filter(
      (item) => item.resource_type === "video"
    ).length;

    console.log("\n================================");
    console.log("MEDIA GENERATION COMPLETED");
    console.log("================================");

    console.log(`Total unique media files: ${uniqueMedia.length}`);
    console.log(`Total images: ${totalImages}`);
    console.log(`Total videos: ${totalVideos}`);
    console.log(`Duplicates removed: ${media.length - uniqueMedia.length}`);
    console.log(`Saved to: ${outputPath}`);

    console.log("================================");

  } catch (error) {
    console.error("\nMedia generation failed:");
    console.error(error.message);

    process.exitCode = 1;
  }
}

// --------------------------------------------------
// RUN GENERATOR
// --------------------------------------------------

generateMediaJson();