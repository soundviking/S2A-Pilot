import Foundation
import PDFKit

@main struct PDFTests {
    static func main() throws {
        let first = ShowCueProject.Cue(index:1,time:0,type:nil,name:"Début — Mégane",description:"Musique et lumière : entrée de l’artiste.",isBase:nil,imagePath:nil,mediaActions:nil)
        let long = ShowCueProject.Cue(index:2,time:59.125,type:nil,name:"Cue modifiée",description:String(repeating:"Longue consigne lisible avec accents : scène et éclairage. ",count:900)+"FINCONSIGNE",isBase:nil,imagePath:nil,mediaActions:nil)
        let last = ShowCueProject.Cue(index:3,time:123,type:nil,name:"Sortie finale",description:"Texte actuel Bridge",isBase:nil,imagePath:nil,mediaActions:nil)
        let show = SavedShowCue(groupID:"selected",mediaID:nil,audioID:nil,title:"Numéro sélectionné",cues:[last,first,long],imagePaths:[:],importedAt:Date(),showDuration:150)
        let bytes = try BridgeRundownPDF.data(show:show,title:"Numéro sélectionné",projectFolder:nil,language:"fr")
        guard let document = PDFDocument(data:bytes), let text = document.string else { fatalError("Unreadable PDF") }
        precondition(document.pageCount > 2,"Long notes must paginate")
        for required in ["Début", "Mégane", "Cue modifiée", "FINCONSIGNE", "Sortie finale", "Texte actuel Bridge", "00:59.125", "02:03.000"] { if !text.contains(required) { FileHandle.standardError.write(Data(("Missing PDF token: "+required+"; tail: "+String(text.suffix(800))+"\n").utf8)) };precondition(text.contains(required),required) }
        precondition(text.range(of:"Début")!.lowerBound < text.range(of:"Sortie finale")!.lowerBound,"Chronological cue order")
        let name = BridgeRundownPDF.suggestedName("../Numéro/étoile: scène")
        precondition(!name.contains("/") && !name.contains(":") && name.hasSuffix(".pdf"))
        let catalog = try JSONDecoder().decode([String:[String:String]].self,from:Data(contentsOf:URL(fileURLWithPath:"locales/interface.json")))
        let translated = try BridgeRundownPDF.data(show:show,title:"Selected act",projectFolder:nil,language:"en",catalog:catalog)
        precondition(PDFDocument(data:translated)!.string!.contains(catalog["Conduite technique"]!["en"]!))
        try bytes.write(to:URL(fileURLWithPath:CommandLine.arguments[1]).appendingPathComponent("bridge-rundown-test.pdf"))
        print("PASS native PDF: current selected act, accents, edited text/times, chronology, long-note pagination, safe filename and localized heading")
    }
}
