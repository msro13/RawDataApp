Pod::Spec.new do |s|
  s.name           = 'Gamepads'
  s.version        = '1.0.0'
  s.summary        = 'The game controllers paired with an iPhone or iPad'
  s.description    = s.summary
  s.license        = 'UNLICENSED'
  s.author         = 'Runway 35'
  s.homepage       = 'https://runway35.com'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'GameController'

  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
