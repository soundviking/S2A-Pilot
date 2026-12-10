import Foundation

@main struct MemoryTests {
    static func main() throws {
        let root = URL(fileURLWithPath:CommandLine.arguments[1]).appendingPathComponent("share-memory-test")
        let credentials = Data("{\"id\":\"same-link\",\"expires\":42}".utf8)
        try BridgeShareMemory.save(credentials,workspace:"../workspace/a",directory:root)
        precondition(BridgeShareMemory.load("../workspace/a",directory:root)==credentials,"Relaunch must recover the exact saved link")
        precondition(BridgeShareMemory.load("workspace-b",directory:root)==nil,"Workspaces must stay isolated")
        let file = BridgeShareMemory.file("../workspace/a",directory:root)
        precondition(file.deletingLastPathComponent().standardizedFileURL.path==root.standardizedFileURL.path)
        let attributes = try FileManager.default.attributesOfItem(atPath:file.path)
        precondition((attributes[.posixPermissions] as! NSNumber).intValue==0o600,"Host credentials are owner-only")
        BridgeShareMemory.remove("../workspace/a",directory:root)
        precondition(BridgeShareMemory.load("../workspace/a",directory:root)==nil,"Explicit stop removes restart information")
        print("PASS Bridge saved share: exact restart identity, workspace isolation, private file permissions and explicit-stop removal")
    }
}
