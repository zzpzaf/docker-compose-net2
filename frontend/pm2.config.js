
// version 0.0.3 - 261217 - watch removed. The deploy script (frontend build-and-deploy.sh) swaps
// the build folder with two mv's and then runs `pm2 reload node-server` itself. After the swap,
// pm2's watch followed the renamed old folder (wwwroot.prev), so it never saw a new build.
// The new setting is used when pm2 starts node-server again (a container start runs
// start_frontend.sh, which runs `pm2 start` with this file).

// version 0.0.2 - 250525
// -----------------------------------------------------------------------------------------------
// The nterpreter node has been added to the running script 
// The script from:
//      script: "/usr/share1/nginx/wwwroot/server/server.mjs",
// changed to:
//       script: "/usr/share1/nginx/wwwroot/server/server.mjs",
//        interpreter: "node", // Tells PM2 to use Node.js
// 
// This tells PM2 what runtime to use to launch your script.
// By default, PM2 tries to infer whether it’s a JavaScript or TypeScript file, or maybe a binary.
// interpreter: "node" explicitly tells PM2:  "Use Node.js to run this script."
// This is especially important when you're running .mjs (ES Module) files, or when you're using .ts files and need to specify something like ts-node.
// Note if you had run it vis bash, it should had been: 
// pm2 start /usr/share1/nginx/wwwroot/server/server.mjs --interpreter node




// version 0.0.1 - 241117
// ------------------------------------------------------------------------------------------------
// The pm2 configuration file tor starting the node (express) server 
// (which handles Angular SSR requests)
// This configuration script configures the pm2 to run the node (express) server as a pm2 service. 
// Moreover, it also monitors every 1sec. for any updates of the server.mjs file, 
// and if it senses a newer file, it reruns automatically the service.
// -------------------------------------------------------------------------------------------------

module.exports = {
    apps: [
      {
        name: "node-server",
        script: "/usr/share1/nginx/wwwroot/server/server.mjs",
//        interpreter: "node", 
        // 261217 - no watch: the deploy script reloads node-server (see version 0.0.3 above).
        // watch: ["/usr/share1/nginx/wwwroot/server/"],
        // ignore_watch: ["node_modules", "logs"],
        // watch_delay: 1000,
      }
    ]
  };
  