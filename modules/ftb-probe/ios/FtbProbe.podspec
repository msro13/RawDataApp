# The windshield spike's memory probe (FtbProbeModule.swift), a local Expo module.
Pod::Spec.new do |s|
  s.name           = 'FtbProbe'
  s.version        = '1.0.0'
  s.summary        = 'The app process memory, for the windshield spike'
  s.description    = 'The app process physical footprint and the memory left before iOS ends it.'
  s.author         = ''
  s.homepage       = 'https://example.invalid/ftb-probe'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,swift}'
end
