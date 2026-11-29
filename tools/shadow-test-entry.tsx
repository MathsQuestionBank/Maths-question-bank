// Dedicated synthetic-test entrypoint. Vite transforms these imports rather
// than relying on pre-optimised /node_modules/.vite/deps paths that may not
// exist when the private-shadow fixture is first requested.
import React from "react";
import {createRoot} from "react-dom/client";
import ShadowPaperImporter from "../src/ShadowPaperImporter";
import "../src/styles.css";

const root=document.getElementById("root");
if(root)createRoot(root).render(<React.StrictMode><ShadowPaperImporter/></React.StrictMode>);
