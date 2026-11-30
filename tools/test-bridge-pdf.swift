import Foundation

@main struct PDFPayloadTests {
    static func main() throws {
        let folder = URL(fileURLWithPath:CommandLine.arguments[1]).appendingPathComponent("pdf-payload")
        try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
        let visual = Data([137,80,78,71]);try visual.write(to:folder.appendingPathComponent("visual.png"))
        let cue = ShowCueProject.Cue(index:7,time:49.8,type:nil,name:"CUE 5 — Descente",description:"Texte actuel",isBase:nil,imagePath:nil,mediaActions:nil)
        let show = SavedShowCue(groupID:"selected",mediaID:nil,audioID:nil,title:"Original",cues:[cue],imagePaths:["7":"visual.png"],importedAt:Date(),showDuration:640.6)
        let payload = try BridgeRundownPayload.make(show:show,title:"Rolabola Mégane Alrex",language:"fr",projectFolder:folder)
        precondition(payload["title"] as? String == "Rolabola Mégane Alrex")
        precondition(payload["duration"] as? Double == 640.6)
        let rows = payload["cues"] as! [[String:Any]]
        precondition(rows[0]["time"] as? Double == 49.8 && rows[0]["description"] as? String == "Texte actuel")
        let image = (payload["images"] as! [String:String])["7"]!
        precondition(image == "data:image/png;base64,"+visual.base64EncodedString(),"Original image bytes are preserved for Pilot's converter")
        let source = try String(contentsOfFile:"S2A-Copilot/Sources/BridgeShowView.swift",encoding:.utf8)
        let pdfHandler = source.components(separatedBy: "if body[\"type\"] as? String == \"rundownPDF\"")[1].components(separatedBy: "if body[\"type\"] as? String == \"select\"")[0]
        precondition(!pdfHandler.contains("NSWorkspace.shared.open"),"PDF stays in the Bridge popup")
        precondition(source.contains("window.S2ABridgePDF.receive") && source.contains("NSSavePanel"))
        print("PASS Bridge PDF data: selected act, current cues/times, original image bytes, shared popup and explicit native Save panel")
    }
}
