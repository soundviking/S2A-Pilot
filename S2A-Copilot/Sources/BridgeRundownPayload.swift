import Foundation

/// Supplies source data and original visuals to Pilot's shared PDF generator.
enum BridgeRundownPayload {
    static func make(show: SavedShowCue, title: String, language: String, projectFolder: URL?) throws -> [String: Any] {
        let sorted = show.cues.sorted { $0.time == $1.time ? $0.index < $1.index : $0.time < $1.time }
        let encoded = try JSONEncoder().encode(sorted)
        let rows = try JSONSerialization.jsonObject(with:encoded)
        var images: [String:String] = [:]
        for cue in sorted {
            guard let path = show.imagePaths[String(cue.index)] else { continue }
            let url: URL
            if path.hasPrefix("/") { url = URL(fileURLWithPath:path) }
            else if let projectFolder { url = projectFolder.appendingPathComponent(path) }
            else { throw CocoaError(.fileReadNoSuchFile) }
            let data = try Data(contentsOf:url)
            let mime = ["png":"image/png","jpg":"image/jpeg","jpeg":"image/jpeg","webp":"image/webp","gif":"image/gif"][url.pathExtension.lowercased()] ?? "image/jpeg"
            images[String(cue.index)] = "data:"+mime+";base64,"+data.base64EncodedString()
        }
        let types = try JSONSerialization.jsonObject(with:JSONEncoder().encode(show.customCueTypes ?? []))
        return ["title":title,"language":language,"conductType":show.conductType ?? "autopilot",
                "duration":show.showDuration ?? sorted.map(\.time).max() ?? 0,
                "cues":rows,"images":images,"customCueTypes":types]
    }
}
