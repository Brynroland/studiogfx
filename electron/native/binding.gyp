{
  "targets": [
    {
      "target_name": "spout_module",
      "sources": [ "spout_module.cpp" ],
      "include_dirs": [
        "<!@(node -p \"try { require('node-addon-api').include } catch (e) { console.log('') }\")"
      ],
      "defines": [ "NAPI_DISABLE_CPP_EXCEPTIONS" ],
      "conditions": [
        ["OS=='win'", {
          "libraries": [
            "d3d11.lib",
            "dxgi.lib"
          ],
          "msvs_settings": {
            "VCCLCompilerTool": {
              "ExceptionHandling": 1,
              "AdditionalOptions": [ "/std:c++17" ]
            }
          }
        }],
        ["OS=='linux'", {
          "cflags_cc": [ "-std=c++17", "-fPIC" ]
        }],
        ["OS=='mac'", {
          "xcode_settings": {
            "CLANG_CXX_LANGUAGE_STANDARD": "c++17",
            "MACOSX_DEPLOYMENT_TARGET": "11.0"
          }
        }]
      ]
    }
  ]
}
